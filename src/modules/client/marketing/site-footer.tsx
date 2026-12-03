import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-(--dg-line)">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <p className="text-lg font-semibold tracking-tight">DrGodly HMS</p>
          <p className="dg-prose text-sm text-(--dg-muted)">
            A modular hospital management system built on FHIR R4, with one sign-in across every
            department.
          </p>
        </div>
        <nav aria-label="Explore" className="space-y-2 text-sm">
          <p className="font-medium">Explore</p>
          <ul className="space-y-2 text-(--dg-muted)">
            <li><Link href="/modules" className="hover:text-(--dg-ink)">Modules</Link></li>
            <li><Link href="/fhir" className="hover:text-(--dg-ink)">FHIR R4</Link></li>
            <li><Link href="/about" className="hover:text-(--dg-ink)">About</Link></li>
          </ul>
        </nav>
        <nav aria-label="Account" className="space-y-2 text-sm">
          <p className="font-medium">Staff</p>
          <ul className="space-y-2 text-(--dg-muted)">
            <li><Link href="/login" className="hover:text-(--dg-ink)">Sign in</Link></li>
            <li><Link href="/console" className="hover:text-(--dg-ink)">Console</Link></li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-(--dg-line) py-5 text-center text-xs text-(--dg-muted)">
        © 2026 DrGodly. All rights reserved.
      </div>
    </footer>
  );
}
