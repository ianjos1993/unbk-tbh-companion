import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

type Variant = "full" | "info" | "success" | "muted" | "statusReady" | "statusCooldown";

const variantClasses: Record<Variant, string> = {
  full: "bg-status-danger font-semibold text-white shadow-[0_0_10px_rgba(239,68,68,0.25)]",
  info: "border border-status-info-border/80 bg-card font-semibold text-status-info",
  success: "border border-status-success-border/80 bg-card font-semibold text-status-success",
  muted: "border border-border/70 bg-panel font-medium text-muted",
  statusReady: "bg-status-success/15 font-bold tabular-nums text-status-success",
  statusCooldown: "bg-status-info/15 font-bold tabular-nums text-status-info",
};

export function Badge({
  children,
  variant = "full",
  className,
}: {
  children: ReactNode;
  variant?: Variant;
  className?: string;
}) {
  return (
    <span
      className={cn("rounded-full px-2 py-0.5 text-[11px]", variantClasses[variant], className)}
    >
      {children}
    </span>
  );
}
