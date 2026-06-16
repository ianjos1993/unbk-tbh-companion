import type { ReactNode } from "react";
import { cn } from "../../lib/cn";

export function Section({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-1.5", className)}>
      <h2 className="m-0 flex items-center gap-2 text-sm font-semibold text-fg">
        <span className="h-3.5 w-0.5 rounded-full bg-accent/70" aria-hidden />
        {title}
      </h2>
      {children}
    </section>
  );
}
