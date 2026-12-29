"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, MailWarning } from "lucide-react";
import { toast } from "sonner";
import { apiFetch, getArabicErrorMessage } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { PublicUser } from "@/types/api";
import { Button } from "@/components/ui/Button";
import { Input, Label } from "@/components/ui/FormFields";
import { Spinner } from "@/components/ui/StateViews";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const triggeredRef = useRef(false);

  const [state, setState] = useState<"idle" | "verifying" | "success" | "error">(
    token ? "verifying" : "idle",
  );
  const [message, setMessage] = useState("");
  const [resendEmail, setResendEmail] = useState("");
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!token || triggeredRef.current) return;
    triggeredRef.current = true;

    apiFetch<{ verified: boolean; user: PublicUser }>("/api/auth/verify-email", {
      method: "POST",
      auth: "none",
      body: { token },
    })
      .then((res) => {
        const currentUser = useAuthStore.getState().user;
        if (currentUser && currentUser.id === res.user.id) {
          useAuthStore.getState().setUser(res.user);
        }
        setState("success");
      })
      .catch((err) => {
        setState("error");
        setMessage(getArabicErrorMessage(err));
      });
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setResending(true);
    try {
      await apiFetch("/api/auth/resend-verification", {
        method: "POST",
        auth: "optional",
        body: { email: resendEmail.trim() },
      });
      toast.success("لو في حساب غير مفعل بالإيميل ده، بعتنالك رابط جديد.");
      setResendEmail("");
    } catch (err) {
      toast.error(getArabicErrorMessage(err));
    } finally {
      setResending(false);
    }
  };

  if (state === "verifying") {
    return <Spinner label="جاري تفعيل بريدك الإلكتروني..." />;
  }

  if (state === "success") {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
          <CheckCircle2 className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-extrabold text-charcoal">تم تفعيل حسابك بنجاح</h1>
        <p className="mt-2 text-sm text-charcoal-muted">
          شكراً لتأكيد بريدك الإلكتروني. تقدر تكمل تسوق أو تتابع طلباتك دلوقتي.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            href="/account/orders"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-clay-dark px-5 text-sm font-bold text-white hover:bg-clay-hover"
          >
            عرض طلباتي
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-sand-deep bg-surface px-5 text-sm font-semibold text-charcoal hover:border-clay"
          >
            الذهاب للمتجر
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
          <MailWarning className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-extrabold text-charcoal">
          {state === "error" ? "تعذر تفعيل البريد" : "إعادة إرسال رابط التفعيل"}
        </h1>
        <p className="mt-1.5 text-sm text-charcoal-muted">
          {message || "اكتب بريدك الإلكتروني وهنبعتلك رابط تفعيل جديد."}
        </p>
      </div>

      <form onSubmit={handleResend} className="space-y-4">
        <div>
          <Label htmlFor="verify-email" required>
            البريد الإلكتروني
          </Label>
          <Input
            id="verify-email"
            type="email"
            dir="ltr"
            required
            placeholder="you@example.com"
            value={resendEmail}
            onChange={(e) => setResendEmail(e.target.value)}
            className="text-start"
          />
        </div>
        <Button type="submit" fullWidth size="lg" loading={resending}>
          إرسال رابط تفعيل جديد
        </Button>
      </form>

      <p className="mt-6 text-center text-sm">
        <Link href="/login" className="font-bold text-clay-dark hover:underline">
          العودة لتسجيل الدخول
        </Link>
      </p>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
