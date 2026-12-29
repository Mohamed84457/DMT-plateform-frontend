import type { SignedUpload } from "@/types/api";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface CloudinaryUploadResult {
  public_id: string;
  version: number;
  signature: string;
  format?: "jpg" | "jpeg" | "png" | "webp";
  secure_url?: string;
}

// valid uploaded file 
export function validateImageFile(file: File): string | null {
  if (!ALLOWED_TYPES.has(file.type)) {
    return "اختار صورة بصيغة JPG أو PNG أو WEBP";
  }
  if (file.size > MAX_SIZE_BYTES) {
    return "حجم الصورة لازم يكون أقل من 5 ميجا";
  }
  return null;
}

export function parseCloudinaryUploadError(
  status: number,
  responseText: string,
): string {
  let detail = "";
  try {
    const parsed = JSON.parse(responseText) as { error?: { message?: string } };
    detail = parsed?.error?.message?.trim() || "";
  } catch {
    detail = "";
  }

  const lower = detail.toLowerCase();
  if (lower.includes("invalid signature")) {
    return "فشل توقيع الرفع (Invalid Signature): تأكد من أن CLOUDINARY_API_SECRET في السيرفر (backend/.env) صحيح ومطابق لحسابك.";
  }
  if (lower.includes("unknown api key") || lower.includes("invalid api_key")) {
    return "مفتاح Cloudinary API غير صحيح: راجع CLOUDINARY_API_KEY و CLOUDINARY_CLOUD_NAME في السيرفر.";
  }
  if (lower.includes("stale request")) {
    return "توقيت الجهاز/السيرفر غير متطابق مع Cloudinary (Stale request). اضبط الساعة التلقائية وجرب تاني.";
  }
  if (lower.includes("cloud name") || lower.includes("invalid cloud") || status === 404) {
    return "اسم سحابة Cloudinary غير صحيح: راجع CLOUDINARY_CLOUD_NAME في backend/.env.";
  }
  if (detail) {
    return `الصورة مترفعتش (${status}): ${detail}`;
  }
  return `الصورة مترفعتش (كود ${status})، جرب تاني`;
}

export function uploadToCloudinary(
  file: File,
  signed: SignedUpload,
  onProgress?: (percent: number) => void,
): Promise<CloudinaryUploadResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    return Promise.reject(new Error(validationError));
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", signed.apiKey);
  formData.append("signature", signed.signature);
  for (const [key, value] of Object.entries(signed.params)) {
    formData.append(key, String(value));
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(signed.cloudName)}/image/upload`;

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", endpoint);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const data = JSON.parse(xhr.responseText) as CloudinaryUploadResult;
          onProgress?.(100);
          resolve(data);
        } catch {
          reject(new Error("استجابة غير متوقعة من خدمة الصور"));
        }
      } else {
        reject(new Error(parseCloudinaryUploadError(xhr.status, xhr.responseText)));
      }
    };

    xhr.onerror = () => reject(new Error("فشل الاتصال بخدمة رفع الصور"));
    xhr.onabort = () => reject(new Error("تم إلغاء رفع الصورة"));
    xhr.send(formData);
  });
}
