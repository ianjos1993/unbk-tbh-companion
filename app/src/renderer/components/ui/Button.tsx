import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type Variant = "default" | "primary" | "danger" | "ghost" | "success";
type Size = "default" | "lg" | "sm";

const variantClasses: Record<Variant, string> = {
  default:
    "border-border/70 bg-card/80 text-fg backdrop-blur-sm hover:border-accent/40 hover:bg-card",
  primary: "app-btn-primary border-transparent font-semibold text-accent-fg",
  danger: "border-danger/60 bg-danger/5 text-danger-fg hover:bg-danger/10",
  ghost: "border-transparent bg-transparent text-muted hover:bg-panel hover:text-fg",
  success:
    "border-status-success-border/70 bg-status-success/10 font-semibold text-status-success hover:bg-status-success/18",
};

const sizeClasses: Record<Size, string> = {
  default: "px-3.5 py-1.5 text-[13px]",
  lg: "px-4 py-2.5 text-[13px]",
  sm: "px-2.5 py-0.5 text-xs",
};

export function Button({
  className,
  variant = "default",
  size = "default",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex cursor-pointer items-center justify-center rounded-xl border transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-50",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  );
}
