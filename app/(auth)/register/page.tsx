"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { registerSchema, type RegisterFormValues } from "@/schemas";
import { apiFetch, getArabicErrorMessage, mergeLocalCartWithServer } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { useCartStore } from "@/lib/cart-store";
import { safeInternalPath } from "@/lib/format";
import type { AuthResponse } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { FieldError, Input, Label } from "@/components/ui/FormFields";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { Spinner } from "@/components/ui/StateViews";

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeInternalPath(searchParams.get("next"), "/account/orders");
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: "", email: "", password: "" },
  });

  const completeAuth = async (data: AuthResponse, isGoogle = false) => {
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

    const localItems = useCartStore.getState().items;
    const merged = await mergeLocalCartWithServer(localItems);
    useCartStore.getState().replaceItems(merged);

    if (!isGoogle && data.verificationEmailSent) {
      toast.success("تم إنشاء حسابك! ابعتنالك رابط تفعيل على إيميلك.");
    } else {
      toast.success(`أهلاً بيك يا ${data.user.name}`);
    }
    router.replace(nextPath);
  };

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError(null);
    try {
      const data = await apiFetch<AuthResponse>("/api/auth/register", {
        method: "POST",
        auth: "none",
        body: values,
      });
      await completeAuth(data);
    } catch (err) {
      setFormError(getArabicErrorMessage(err));
    }
  };

  const handleGoogleCredential = async (idToken: string) => {
    setFormError(null);
    setGoogleLoading(true);
    try {
      const data = await apiFetch<AuthResponse>("/api/auth/google", {
        method: "POST",
        auth: "none",
        body: { idToken },
      });
      await completeAuth(data, true);
    } catch (err) {
      const msg = getArabicErrorMessage(err);
      setFormError(msg);
      toast.error(msg);
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-extrabold text-charcoal">إنشاء حساب جديد</h1>
        <p className="mt-1.5 text-sm text-charcoal-muted">
          خطوة واحدة وتتابع كل طلباتك بسهولة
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
          <Label htmlFor="reg-name" required>
            الاسم
          </Label>
          <Input
            id="reg-name"
            type="text"
            autoComplete="name"
            placeholder="مثال: أحمد محمد"
            invalid={Boolean(errors.name)}
            {...register("name")}
          />
          <FieldError message={errors.name?.message} />
        </div>

        <div>
          <Label htmlFor="reg-email" required>
            البريد الإلكتروني
          </Label>
          <Input
            id="reg-email"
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

        <div>
          <Label htmlFor="reg-password" required>
            كلمة المرور
          </Label>
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              dir="ltr"
              autoComplete="new-password"
              placeholder="8 أحرف على الأقل"
              invalid={Boolean(errors.password)}
              className="pe-11 text-start"
              {...register("password")}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 end-0 flex w-11 cursor-pointer items-center justify-center text-charcoal-soft hover:text-charcoal"
              aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          <FieldError message={errors.password?.message} />
        </div>

        <Button
          type="submit"
          size="lg"
          fullWidth
          loading={isSubmitting}
          disabled={googleLoading}
        >
          إنشاء الحساب
        </Button>
      </form>

      <GoogleSignInButton
        onCredential={handleGoogleCredential}
        disabled={isSubmitting || googleLoading}
        text="signup_with"
      />

      <p className="mt-6 text-center text-sm text-charcoal-muted">
        عندك حساب بالفعل؟{" "}
        <Link href="/login" className="font-bold text-clay-dark hover:underline">
          سجل الدخول
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <RegisterForm />
    </Suspense>
  );
}
