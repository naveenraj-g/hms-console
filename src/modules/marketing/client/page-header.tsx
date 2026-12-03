import type { ReactNode } from "react";

export function PageHeader({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: string;
  children?: ReactNode;
}) {
  return (
    <header className="mx-auto w-full max-w-6xl px-5 pt-14 pb-10">
      {children}
      <h1 className="text-4xl font-bold sm:text-5xl">{title}</h1>
      {intro && <p className="dg-prose mt-5 text-lg text-(--dg-muted)">{intro}</p>}
    </header>
  );
}
