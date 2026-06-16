import type { ReactNode } from "react";

export function TabHeader({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-1 flex flex-col gap-2">
      <h1 className="app-page-title m-0">{title}</h1>
      {intro ? (
        <p className="m-0 max-w-2xl text-[13px] leading-relaxed text-muted">{intro}</p>
      ) : null}
      {children}
    </header>
  );
}
