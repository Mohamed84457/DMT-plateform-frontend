"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { loginSchema, type LoginFormValues } from "@/schemas";
import { apiFetch, getArabicErrorMessage, mergeLocalCartWithServer } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import { useCartStore } from "@/lib/cart-store";
import { safeInternalPath } from "@/lib/format";
import type { AuthResponse } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { FieldError, Input, Label } from "@/components/ui/FormFields";
import { GoogleSignInButton } from "@/components/auth/GoogleSignInButton";
import { Spinner } from "@/components/ui/StateViews";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeInternalPath(searchParams.get("next"), "/");
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const completeAuth = async (data: AuthResponse) => {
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

    toast.success(`أهلاً بيك يا ${data.user.name}`);
    const target =
      nextPath === "/" && (data.user.role === "admin" || data.user.role === "manager")
        ? "/admin"
        : nextPath;
    router.replace(target);
  };

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null);
    try {
      const data = await apiFetch<AuthResponse>("/api/auth/login", {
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
      await completeAuth(data);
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
        <h1 className="text-2xl font-extrabold text-charcoal">تسجيل الدخول</h1>
        <p className="mt-1.5 text-sm text-charcoal-muted">
          تابع طلباتك واحفظ عناوينك لطلب أسرع في المرة الجاية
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
          <Label htmlFor="login-email" required>
            البريد الإلكتروني
          </Label>
          <Input
            id="login-email"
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
          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor="login-password" required className="mb-0">
              كلمة المرور
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-clay-dark hover:underline"
            >
              نسيت كلمة المرور؟
            </Link>
          </div>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? "text" : "password"}
              dir="ltr"
              autoComplete="current-password"
              placeholder="••••••••"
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
          دخول
        </Button>
      </form>

      <GoogleSignInButton
        onCredential={handleGoogleCredential}
        disabled={isSubmitting || googleLoading}
        text="continue_with"
      />

      <p className="mt-6 text-center text-sm text-charcoal-muted">
        معندكش حساب؟{" "}
        <Link
          href={nextPath !== "/" ? `/register?next=${encodeURIComponent(nextPath)}` : "/register"}
          className="font-bold text-clay-dark hover:underline"
        >
          اعمل حساب جديد
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <LoginForm />
    </Suspense>
  );
}
