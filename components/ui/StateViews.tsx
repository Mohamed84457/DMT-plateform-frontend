"use client";

import { useState } from "react";
import { AlertCircle, Check, Copy, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./Button";

export function Spinner({ label = "جاري التحميل..." }: { label?: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-16 text-charcoal-muted">
      <Loader2 className="h-7 w-7 animate-spin text-clay" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-sand-deep bg-sand-light/60 px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-surface text-clay shadow-sm">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-charcoal">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm leading-relaxed text-charcoal-muted">
          {description}
        </p>
      )}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "حصلت مشكلة في تحميل البيانات",
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-rose-200 bg-rose-50/70 px-6 py-12 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface text-rose-600 shadow-sm">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-charcoal">{title}</h3>
      {message && (
        <p className="mt-1.5 max-w-md text-sm text-charcoal-muted">{message}</p>
      )}
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-5">
          إعادة المحاولة
        </Button>
      )}
    </div>
  );
}

export function CopyButton({
  value,
  label = "نسخ",
  className = "",
}: {
  value: string;
  label?: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success("تم النسخ");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("تعذر النسخ، انسخ يدوياً");
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={handleCopy}
      className={`shrink-0 ${className}`}
      aria-label={`نسخ ${value}`}
    >
      {copied ? (
        <>
          <Check className="h-4 w-4 text-emerald-700" />
          <span>اتنسخ</span>
        </>
      ) : (
        <>
          <Copy className="h-4 w-4" />
          <span>{label}</span>
        </>
      )}
    </Button>
  );
}
