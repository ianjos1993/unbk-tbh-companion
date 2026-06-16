import type { ReactNode } from "react";

export function ProgressBar({ percent, label }: { percent: number; label?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="h-2.5 overflow-hidden rounded-full border border-border/40 bg-panel/80">
        <div
          className="h-full rounded-full bg-[var(--gradient-brand)] shadow-[0_0_10px_var(--glow-accent)] transition-[width] duration-300 ease-out"
          style={{ width: `${percent}%` }}
        />
      </div>
      {label}
    </div>
  );
}
