import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { resourceIndex } from "@/modules/shared/marketing/modules-data";

export function FhirTeaser() {
  const top = resourceIndex().slice(0, 10);

  return (
    <section className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-16 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
      <div className="space-y-5">
        <h2 className="text-3xl font-bold">Built on FHIR R4, not bolted on</h2>
        <p className="dg-prose text-(--dg-muted)">
          FHIR is the standard way healthcare systems describe patients, visits, orders and results.
          Our modules store their data as FHIR resources from the start. That makes records easier to
          share with other systems, and it means one module&apos;s data is already in the shape the
          next module expects.
        </p>
        <Link href="/fhir" className={cn(buttonVariants({ variant: "outline" }))}>
          See every resource and module
        </Link>
      </div>

      <div>
        <p className="mb-3 text-sm text-(--dg-muted)">Resources used by the most modules</p>
        <ul className="divide-y divide-(--dg-line) rounded-xl border border-(--dg-line) bg-(--dg-surface)">
          {top.map((r) => (
            <li key={r.resource} className="flex items-center justify-between gap-4 px-4 py-2.5">
              <span className="dg-code text-sm">{r.resource}</span>
              <span className="text-sm text-(--dg-muted)">{r.modules.length} modules</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
