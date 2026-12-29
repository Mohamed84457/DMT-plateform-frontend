"use client";

import { useRef, useState } from "react";
import { ImagePlus, RefreshCw, UploadCloud, X } from "lucide-react";
import { toast } from "sonner";
import { uploadToCloudinary, validateImageFile, type CloudinaryUploadResult } from "@/lib/upload";
import { getArabicErrorMessage } from "@/lib/api";
import type { SignedUpload } from "@/types/api";

interface UploadItem {
  id: string;
  file: File;
  previewUrl: string;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
}

interface ImageUploaderProps {
  getSignature: () => Promise<SignedUpload>;
  onUploaded: (result: CloudinaryUploadResult, previewUrl: string) => void;
  multiple?: boolean;
  label?: string;
  helperText?: string;
  disabled?: boolean;
}

export function ImageUploader({
  getSignature,
  onUploaded,
  multiple = false,
  label = "ارفع صورة",
  helperText = "JPG أو PNG أو WEBP — بحد أقصى 5 ميجا",
  disabled = false,
}: ImageUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [dragActive, setDragActive] = useState(false);

  const runUpload = async (itemId: string, file: File, previewUrl: string) => {
    setItems((prev) =>
      prev.map((i) =>
        i.id === itemId ? { ...i, status: "uploading", progress: 5, error: undefined } : i,
      ),
    );

    try {
      const signed = await getSignature();
      const result = await uploadToCloudinary(file, signed, (percent) => {
        setItems((prev) =>
          prev.map((i) => (i.id === itemId ? { ...i, progress: percent } : i)),
        );
      });

      setItems((prev) =>
        prev.map((i) => (i.id === itemId ? { ...i, status: "done", progress: 100 } : i)),
      );
      onUploaded(result, previewUrl);

      // Clean finished row after a moment to keep UI tidy
      setTimeout(() => {
        setItems((prev) => prev.filter((i) => i.id !== itemId));
      }, 900);
    } catch (err) {
      const msg = getArabicErrorMessage(err, "الصورة مترفعتش، جرب تاني");
      setItems((prev) =>
        prev.map((i) => (i.id === itemId ? { ...i, status: "error", error: msg } : i)),
      );
      toast.error(msg);
    }
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || disabled) return;
    const files = multiple ? Array.from(fileList) : [fileList[0]];

    for (const file of files) {
      const err = validateImageFile(file);
      if (err) {
        toast.error(err);
        continue;
      }
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const previewUrl = URL.createObjectURL(file);
      setItems((prev) => [
        ...prev,
        { id, file, previewUrl, progress: 0, status: "uploading" },
      ]);
      void runUpload(id, file, previewUrl);
    }

    if (inputRef.current) inputRef.current.value = "";
  };

  const removeItem = (id: string) => {
    setItems((prev) => {
      const found = prev.find((i) => i.id === id);
      if (found) URL.revokeObjectURL(found.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors ${
          dragActive
            ? "border-clay bg-clay-soft/60"
            : "border-sand-deep bg-sand-light/60 hover:border-clay/60 hover:bg-sand-light"
        } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
      >
        <div className="mb-2.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-clay shadow-sm">
          {multiple ? (
            <ImagePlus className="h-6 w-6" />
          ) : (
            <UploadCloud className="h-6 w-6" />
          )}
        </div>
        <p className="text-sm font-bold text-charcoal">{label}</p>
        <p className="mt-1 text-xs text-charcoal-muted">{helperText}</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />
      </div>

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-sand-deep bg-surface p-2.5"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.previewUrl}
                alt={item.file.name}
                className="h-12 w-12 shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-charcoal">
                  {item.file.name}
                </p>
                {item.status === "uploading" && (
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-sand">
                    <div
                      className="h-full rounded-full bg-clay transition-all duration-200"
                      style={{ width: `${item.progress}%` }}
                    />
                  </div>
                )}
                {item.status === "done" && (
                  <p className="mt-0.5 text-xs font-medium text-emerald-700">
                    تم الرفع بنجاح
                  </p>
                )}
                {item.status === "error" && (
                  <p className="mt-0.5 text-xs font-medium text-rose-700">
                    {item.error}
                  </p>
                )}
              </div>
              {item.status === "error" && (
                <button
                  type="button"
                  onClick={() => void runUpload(item.id, item.file, item.previewUrl)}
                  className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-sand text-charcoal hover:bg-sand-deep"
                  aria-label="إعادة المحاولة"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => removeItem(item.id)}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-charcoal-soft hover:bg-rose-50 hover:text-rose-700"
                aria-label="إزالة"
              >
                <X className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
