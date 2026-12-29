"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, MailWarning } from "lucide-react";
import { toast } from "sonner";
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from "@/schemas";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { AuthResponse } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { FieldError, Input, Label } from "@/components/ui/FormFields";

export default function SecurityPage() {
  const user = useAuthStore((s) => s.user);
  const [resending, setResending] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const handleResendVerification = async () => {
    setResending(true);
    try {
      await apiFetch("/api/auth/resend-verification", {
        method: "POST",
        auth: "required",
      });
      toast.success("بعتنالك رابط التفعيل على إيميلك");
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  const onSubmit = async (values: ChangePasswordFormValues) => {
    try {
      const data = await apiFetch<AuthResponse>("/api/auth/change-password", {
        method: "POST",
        auth: "required",
        body: {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        },
      });
      useAuthStore.getState().setSession(
        {
          tokenType: data.tokenType,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
          expiresIn: data.expiresIn,
          refreshExpiresIn: data.refreshExpiresIn,
        },
        data.user,
      );
      toast.success("تم تغيير كلمة المرور وتحديث جلستك بنجاح");
      reset();
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-charcoal">الأمان وكلمة المرور</h1>
        <p className="mt-1 text-sm text-charcoal-muted">
          تحقق من حالة بريدك الإلكتروني أو حدّث كلمة مرور حسابك
        </p>
      </div>

      {/* Email verification status */}
      <div className="rounded-3xl border border-sand-deep/75 bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                user?.emailVerified
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {user?.emailVerified ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <MailWarning className="h-5 w-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-extrabold text-charcoal">
                {user?.emailVerified
                  ? "بريدك الإلكتروني مفعّل"
                  : "بريدك الإلكتروني غير مفعّل"}
              </p>
              <p className="text-xs text-charcoal-soft" dir="ltr">
                {user?.email}
              </p>
            </div>
          </div>

          {!user?.emailVerified && (
            <Button
              variant="secondary"
              size="sm"
              loading={resending}
              onClick={() => void handleResendVerification()}
            >
              إرسال رابط التفعيل
            </Button>
          )}
        </div>
      </div>

      {/* Change password */}
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="max-w-lg rounded-3xl border border-sand-deep/75 bg-surface p-5 sm:p-6"
        noValidate
      >
        <h2 className="mb-4 text-base font-extrabold text-charcoal">
          تغيير كلمة المرور
        </h2>
        <div className="space-y-4">
          <div>
            <Label htmlFor="cp-current" required>
              كلمة المرور الحالية
            </Label>
            <Input
              id="cp-current"
              type="password"
              dir="ltr"
              invalid={Boolean(errors.currentPassword)}
              className="text-start"
              {...register("currentPassword")}
            />
            <FieldError message={errors.currentPassword?.message} />
          </div>

          <div>
            <Label htmlFor="cp-new" required>
              كلمة المرور الجديدة
            </Label>
            <Input
              id="cp-new"
              type="password"
              dir="ltr"
              invalid={Boolean(errors.newPassword)}
              className="text-start"
              {...register("newPassword")}
            />
            <FieldError message={errors.newPassword?.message} />
          </div>

          <div>
            <Label htmlFor="cp-confirm" required>
              تأكيد كلمة المرور الجديدة
            </Label>
            <Input
              id="cp-confirm"
              type="password"
              dir="ltr"
              invalid={Boolean(errors.confirmPassword)}
              className="text-start"
              {...register("confirmPassword")}
            />
            <FieldError message={errors.confirmPassword?.message} />
          </div>

          <Button type="submit" loading={isSubmitting}>
            تحديث كلمة المرور
          </Button>
        </div>
      </form>
    </div>
  );
}
