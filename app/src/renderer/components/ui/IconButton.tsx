import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/cn";

/**
 * Icon-only control. `edge` applies negative margin on one side so the glyph
 * aligns optically with adjacent content (MUI IconButton `edge` pattern).
 */
export function IconButton({
  className,
  edge,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  edge?: "start" | "end";
}) {
  return (
    <button
      type={type}
      className={cn(
        "cursor-pointer rounded-md border-none bg-transparent px-1.5 py-0.5 text-[13px] leading-none text-muted transition-colors duration-150 hover:bg-card/80 hover:text-fg",
        edge === "start" && "-ml-1",
        edge === "end" && "-mr-1",
        className,
      )}
      {...props}
    />
  );
}
