import { z } from "zod";
import { isValidMapUrl, toLatinDigits } from "@/lib/format";

export const egyptPhoneSchema = z
  .string()
  .trim()
  .transform(toLatinDigits)
  .pipe(
    z.string().regex(/^01[0125]\d{8}$/, "اكتب رقم موبايل مصري صحيح (11 رقم يبدأ بـ 010/011/012/015)"),
  );

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("اكتب بريد إلكتروني صحيح"))
  .refine((v) => v.length <= 254, "البريد الإلكتروني طويل جداً");

export const locationSchema = z.object({
  lat: z.number().min(-90, "خط العرض غير صحيح").max(90, "خط العرض غير صحيح"),
  lng: z.number().min(-180, "خط الطول غير صحيح").max(180, "خط الطول غير صحيح"),
  mapUrl: z
    .string()
    .trim()
    .refine((v) => !v || isValidMapUrl(v), "رابط الخريطة لازم يبدأ بـ http:// أو https://")
    .optional(),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "اكتب كلمة المرور").max(128),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "الاسم لازم يكون حرفين على الأقل")
    .max(120, "الاسم طويل جداً"),
  email: emailSchema,
  password: z
    .string()
    .min(8, "كلمة المرور لازم تكون 8 أحرف على الأقل")
    .max(128, "كلمة المرور طويلة جداً"),
});

export const forgotPasswordSchema = z.object({
  email: emailSchema,
});

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(8, "كلمة المرور الجديدة لازم تكون 8 أحرف على الأقل")
      .max(128),
    confirmPassword: z.string().min(1, "أكد كلمة المرور الجديدة"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "كلمتا المرور غير متطابقتين",
  });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "اكتب كلمة المرور الحالية").max(128),
    newPassword: z
      .string()
      .min(8, "كلمة المرور الجديدة لازم تكون 8 أحرف على الأقل")
      .max(128),
    confirmPassword: z.string().min(1, "أكد كلمة المرور الجديدة"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "كلمتا المرور غير متطابقتين",
  });

export const checkoutSchema = z
  .object({
    fulfillmentType: z.enum(["delivery", "pickup"]),
    name: z.string().trim().min(2, "اكتب الاسم بالكامل").max(120),
    phone: egyptPhoneSchema,
    governorate: z.string().trim().max(80).optional(),
    city: z.string().trim().max(100).optional(),
    address: z.string().trim().max(300).optional(),
    location: locationSchema.nullable().optional(),
    notes: z.string().trim().max(500, "الملاحظات طويلة جداً").optional(),
    paymentMethod: z.enum(["cod", "vodafone_cash", "instapay"]),
  })
  .superRefine((data, ctx) => {
    if (data.fulfillmentType === "delivery") {
      if (!data.governorate || data.governorate.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["governorate"],
          message: "اختار المحافظة",
        });
      }
      if (!data.city || data.city.trim().length < 2) {
        ctx.addIssue({
          code: "custom",
          path: ["city"],
          message: "اكتب المدينة أو المنطقة",
        });
      }
      if (!data.address || data.address.trim().length < 5) {
        ctx.addIssue({
          code: "custom",
          path: ["address"],
          message: "اكتب العنوان بالتفصيل (الشارع، رقم المبنى، الشقة)",
        });
      }
    }
  });

export const proofSenderSchema = z.object({
  senderPhone: egyptPhoneSchema,
});

export const addressSchema = z.object({
  label: z.string().trim().min(1, "اكتب اسم للعنوان (مثل: البيت أو الشغل)").max(60),
  recipientName: z.string().trim().min(2, "اكتب اسم المستلم").max(120),
  phone: egyptPhoneSchema,
  governorate: z.string().trim().min(2, "اختار المحافظة").max(80),
  city: z.string().trim().min(2, "اكتب المدينة أو المنطقة").max(100),
  address: z.string().trim().min(5, "اكتب العنوان بالتفصيل").max(300),
  location: locationSchema.nullable().optional(),
  notes: z.string().trim().max(300).optional(),
  isDefault: z.boolean(),
});

export const profileNameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "الاسم لازم يكون حرفين على الأقل")
    .max(120, "الاسم طويل جداً"),
  phone: z
    .string()
    .trim()
    .transform(toLatinDigits)
    .refine(
      (v) => v === "" || /^01[0125]\d{8}$/.test(v),
      "اكتب رقم موبايل مصري صحيح أو اتركه فارغاً",
    ),
});

export const reviewSchema = z.object({
  comment: z
    .string()
    .trim()
    .min(1, "اكتب تعليقك عن المنتج")
    .max(1500, "التعليق طويل جداً (الحد الأقصى 1500 حرف)"),
  rating: z.number().int().min(1).max(5).nullable().optional(),
});

export type LoginFormValues = z.infer<typeof loginSchema>;
export type RegisterFormValues = z.infer<typeof registerSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
export type CheckoutFormInput = z.input<typeof checkoutSchema>;
export type CheckoutFormOutput = z.output<typeof checkoutSchema>;
export type ProofSenderInput = z.input<typeof proofSenderSchema>;
export type ProofSenderOutput = z.output<typeof proofSenderSchema>;
export type AddressFormInput = z.input<typeof addressSchema>;
export type AddressFormOutput = z.output<typeof addressSchema>;
export type ProfileNameFormInput = z.input<typeof profileNameSchema>;
export type ProfileNameFormOutput = z.output<typeof profileNameSchema>;
export type ReviewFormInput = z.input<typeof reviewSchema>;
export type ReviewFormOutput = z.output<typeof reviewSchema>;
