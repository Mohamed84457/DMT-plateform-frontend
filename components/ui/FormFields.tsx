import { forwardRef } from "react";

export function Label({
  className = "",
  required,
  children,
  ...props
}: React.LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label
      className={`mb-1.5 block text-sm font-semibold text-charcoal ${className}`}
      {...props}
    >
      {children}
      {required && <span className="ms-1 text-clay-dark">*</span>}
    </label>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-rose-700">
      {message}
    </p>
  );
}

const controlBase =
  "w-full rounded-xl border border-sand-deep bg-surface px-3.5 text-sm text-charcoal placeholder:text-charcoal-soft/75 transition-colors hover:border-charcoal-soft/50 focus:border-clay focus:outline-none focus:ring-2 focus:ring-clay/15 disabled:cursor-not-allowed disabled:bg-sand-light disabled:opacity-70";

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(({ className = "", invalid, ...props }, ref) => (
  <input
    ref={ref}
    aria-invalid={invalid || undefined}
    className={`${controlBase} h-11 ${invalid ? "border-rose-400 focus:border-rose-600 focus:ring-rose-200" : ""} ${className}`}
    {...props}
  />
));
Input.displayName = "Input";

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(({ className = "", invalid, ...props }, ref) => (
  <textarea
    ref={ref}
    aria-invalid={invalid || undefined}
    className={`${controlBase} min-h-24 py-2.5 leading-relaxed ${invalid ? "border-rose-400 focus:border-rose-600 focus:ring-rose-200" : ""} ${className}`}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export const Select = forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }
>(({ className = "", invalid, children, ...props }, ref) => (
  <select
    ref={ref}
    aria-invalid={invalid || undefined}
    className={`${controlBase} h-11 cursor-pointer pe-9 ${invalid ? "border-rose-400 focus:border-rose-600 focus:ring-rose-200" : ""} ${className}`}
    {...props}
  >
    {children}
  </select>
));
Select.displayName = "Select";

export function Badge({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  );
}

export function Card({
  className = "",
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`rounded-2xl border border-sand-deep/70 bg-surface shadow-[0_1px_3px_rgba(42,38,34,0.04)] ${className}`}
    >
      {children}
    </div>
  );
}
