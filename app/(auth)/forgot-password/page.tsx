"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { forgotPasswordSchema, type ForgotPasswordFormValues } from "@/schemas";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { FieldError, Input, Label } from "@/components/ui/FormFields";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setFormError(null);
    try {
      await apiFetch("/api/auth/forgot-password", {
        method: "POST",
        auth: "none",
        body: values,
      });
      setSent(true);
    } catch (err) {
      setFormError(getArabicErrorMessage(err));
    }
  };

  if (sent) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <MailCheck className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-extrabold text-charcoal">شيك على إيميلك</h1>
        <p className="mt-2 text-sm leading-relaxed text-charcoal-muted">
          لو في حساب مسجل بالبريد ده، بعتنالك رابط لإعادة تعيين كلمة المرور. الرابط صالح لمدة ساعة.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-clay-dark px-5 text-sm font-bold text-white transition-colors hover:bg-clay-hover"
        >
          العودة لتسجيل الدخول
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-extrabold text-charcoal">نسيت كلمة المرور؟</h1>
        <p className="mt-1.5 text-sm text-charcoal-muted">
          اكتب بريدك الإلكتروني وهنبعتلك رابط تغيير كلمة المرور
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800"
        >
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <Label htmlFor="forgot-email" required>
            البريد الإلكتروني
          </Label>
          <Input
            id="forgot-email"
            type="email"
            dir="ltr"
            autoComplete="email"
            placeholder="you@example.com"
            invalid={Boolean(errors.email)}
            className="text-start"
            {...register("email")}
          />
          <FieldError message={errors.email?.message} />
        </div>

        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          إرسال الرابط
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-charcoal-muted">
        افتكرتها؟{" "}
        <Link href="/login" className="font-bold text-clay-dark hover:underline">
          تسجيل الدخول
        </Link>
      </p>
    </div>
  );
}
