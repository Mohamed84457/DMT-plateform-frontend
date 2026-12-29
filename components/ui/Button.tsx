import { forwardRef } from "react";
import { Loader2 } from "lucide-react";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-clay-dark text-white shadow-sm hover:bg-clay-hover active:scale-[0.99] disabled:bg-clay-dark/50",
  secondary:
    "bg-sand text-charcoal hover:bg-sand-deep active:scale-[0.99] disabled:opacity-50",
  outline:
    "border border-sand-deep bg-surface text-charcoal hover:border-clay hover:text-clay-dark active:scale-[0.99] disabled:opacity-50",
  ghost:
    "bg-transparent text-charcoal hover:bg-sand-light hover:text-clay-dark disabled:opacity-50",
  danger:
    "bg-rose-700 text-white shadow-sm hover:bg-rose-800 active:scale-[0.99] disabled:bg-rose-700/50",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-9 px-3.5 text-sm rounded-xl gap-1.5",
  md: "h-11 px-5 text-sm font-semibold rounded-xl gap-2",
  lg: "h-13 px-6 text-base font-bold rounded-2xl gap-2.5",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = "primary",
      size = "md",
      loading = false,
      fullWidth = false,
      disabled,
      className = "",
      children,
      type = "button",
      ...props
    },
    ref,
  ) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={`inline-flex cursor-pointer items-center justify-center whitespace-nowrap font-medium transition-all duration-150 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? "w-full" : ""} ${className}`}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" />}
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
