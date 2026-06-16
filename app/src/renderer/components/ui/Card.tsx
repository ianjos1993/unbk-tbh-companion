import type { HTMLAttributes } from "react";
import { cn } from "../../lib/cn";

type Padding = "default" | "compact" | "none";
type CardElement = "div" | "li";

const paddingClasses: Record<Padding, string> = {
  default: "p-3",
  compact: "p-2.5",
  none: "",
};

export function Card({
  as: Tag = "div",
  className,
  padding = "default",
  ...props
}: HTMLAttributes<HTMLElement> & { as?: CardElement; padding?: Padding }) {
  return (
    <Tag
      className={cn(
        "app-card rounded-2xl border border-border/60 bg-card/90 shadow-[var(--shadow-card)] backdrop-blur-sm",
        paddingClasses[padding],
        className,
      )}
      {...props}
    />
  );
}
