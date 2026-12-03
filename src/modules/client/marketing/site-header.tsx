import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/modules", label: "Modules" },
  { href: "/fhir", label: "FHIR R4" },
  { href: "/about", label: "About" },
];

export function SiteHeader({ signedIn }: { signedIn: boolean }) {
  const cta = signedIn
    ? { href: "/console", label: "Open console" }
    : { href: "/login", label: "Sign in" };

  return (
    <header className="border-b border-(--dg-line) bg-(--dg-paper)">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-6 px-5">
        <Link href="/" className="flex items-baseline gap-2 font-semibold tracking-tight">
          <span className="text-xl">DrGodly</span>
          <span className="text-sm font-medium text-(--dg-muted)">HMS</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-7 text-[0.95rem] md:flex">
          {nav.map((item) => (
            <Link key={item.href} href={item.href} className="text-(--dg-muted) hover:text-(--dg-ink)">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link href={cta.href} className={cn(buttonVariants({ size: "default" }))}>
            {cta.label}
          </Link>

          <details className="dg-menu relative md:hidden">
            <summary
              className="flex size-9 cursor-pointer items-center justify-center rounded-md border border-(--dg-line) bg-(--dg-surface)"
              aria-label="Open menu"
            >
              <span aria-hidden="true" className="block h-0.5 w-4 bg-(--dg-ink) shadow-[0_5px_0_var(--dg-ink),0_-5px_0_var(--dg-ink)]" />
            </summary>
            <nav
              aria-label="Mobile"
              className="absolute right-0 z-20 mt-2 flex w-44 flex-col rounded-md border border-(--dg-line) bg-(--dg-surface) p-1 shadow-sm"
            >
              {nav.map((item) => (
                <Link key={item.href} href={item.href} className="rounded px-3 py-2 hover:bg-(--dg-primary-soft)">
                  {item.label}
                </Link>
              ))}
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
