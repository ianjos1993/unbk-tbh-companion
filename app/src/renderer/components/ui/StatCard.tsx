import type { ReactNode } from "react";
import { Card } from "./Card";
import { cn } from "../../lib/cn";

export function StatCard({
  label,
  value,
  valueFirst = false,
  className,
}: {
  label: ReactNode;
  value: ReactNode;
  valueFirst?: boolean;
  className?: string;
}) {
  return (
    <Card
      padding="compact"
      className={cn("app-stat-card flex flex-col gap-1 border-border/50 bg-panel/60", className)}
    >
      {valueFirst ? (
        <>
          <div className="font-mono text-xl font-bold tracking-tight text-fg">{value}</div>
          <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            {label}
          </div>
        </>
      ) : (
        <>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            {label}
          </span>
          <span className="font-mono text-xl font-bold tracking-tight text-fg">{value}</span>
        </>
      )}
    </Card>
  );
}
