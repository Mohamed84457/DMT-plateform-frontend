"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { resetPasswordSchema, type ResetPasswordFormValues } from "@/schemas";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { FieldError, Input, Label } from "@/components/ui/FormFields";
import { Spinner } from "@/components/ui/StateViews";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  if (!token) {
    return (
      <div className="text-center">
        <h1 className="text-xl font-extrabold text-charcoal">الرابط غير صالح</h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          رابط إعادة تعيين كلمة المرور ناقص أو غير صحيح. اطلب رابط جديد.
        </p>
        <Link
          href="/forgot-password"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-clay-dark px-5 text-sm font-bold text-white hover:bg-clay-hover"
        >
          طلب رابط جديد
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-extrabold text-charcoal">تم تغيير كلمة المرور</h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          تم تحديث كلمة المرور وإلغاء جميع الجلسات القديمة. تقدر تسجل الدخول دلوقتي.
        </p>
        <Link
          href="/login"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-xl bg-clay-dark px-5 text-sm font-bold text-white hover:bg-clay-hover"
        >
          تسجيل الدخول
        </Link>
      </div>
    );
  }

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setFormError(null);
    try {
      await apiFetch("/api/auth/reset-password", {
        method: "POST",
        auth: "none",
        body: { token, newPassword: values.newPassword },
      });
      setDone(true);
    } catch (err) {
      setFormError(getArabicErrorMessage(err));
    }
  };

  return (
    <div>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-extrabold text-charcoal">تعيين كلمة مرور جديدة</h1>
        <p className="mt-1.5 text-sm text-charcoal-muted">
          اختار كلمة مرور قوية (8 أحرف على الأقل)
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
          <Label htmlFor="reset-new" required>
            كلمة المرور الجديدة
          </Label>
          <Input
            id="reset-new"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            placeholder="••••••••"
            invalid={Boolean(errors.newPassword)}
            className="text-start"
            {...register("newPassword")}
          />
          <FieldError message={errors.newPassword?.message} />
        </div>

        <div>
          <Label htmlFor="reset-confirm" required>
            تأكيد كلمة المرور
          </Label>
          <Input
            id="reset-confirm"
            type="password"
            dir="ltr"
            autoComplete="new-password"
            placeholder="••••••••"
            invalid={Boolean(errors.confirmPassword)}
            className="text-start"
            {...register("confirmPassword")}
          />
          <FieldError message={errors.confirmPassword?.message} />
        </div>

        <Button type="submit" size="lg" fullWidth loading={isSubmitting}>
          حفظ كلمة المرور
        </Button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
