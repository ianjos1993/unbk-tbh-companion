import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/cn";

export function ToolbarButton({
  className,
  children,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { children: ReactNode }) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-border/80 bg-card/80 px-2.5 py-1.5 text-xs text-muted shadow-[var(--shadow-card)] transition-all duration-150 hover:border-accent/50 hover:bg-card hover:text-fg",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
