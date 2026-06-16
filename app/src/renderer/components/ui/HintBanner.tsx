import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export function HintBanner({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "app-hint-banner rounded-2xl border border-border/50 border-l-[3px] border-l-gold bg-card/80 px-4 py-3 text-[13px] leading-relaxed shadow-[var(--shadow-card)] backdrop-blur-sm",
        className,
      )}
    >
      {children}
    </div>
  );
}
