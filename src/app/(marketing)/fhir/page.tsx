import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/modules/client/marketing/page-header";
import { ResourceChip } from "@/modules/client/marketing/resource-chip";
import { resourceIndex } from "@/modules/shared/marketing/modules-data";

export const metadata: Metadata = {
  title: "FHIR R4 | DrGodly HMS",
  description: "How DrGodly HMS uses FHIR R4 resources, and which modules use each one.",
};

const reasons = [
  {
    title: "A shared vocabulary",
    text: "A patient, a visit and a lab result mean the same thing in every module, because they are the same FHIR resources.",
  },
  {
    title: "Fewer hand-offs",
    text: "An order placed at the doctor's desk is the record the lab works from. It isn't re-keyed or exported.",
  },
  {
    title: "Easier to connect",
    text: "Other FHIR-capable systems already know the shape of this data, so sharing it is a mapping exercise instead of a custom build.",
  },
];

export default function FhirPage() {
  const index = resourceIndex();

  return (
    <>
      <PageHeader
        title="Built on FHIR R4"
        intro="FHIR is the healthcare standard for describing clinical and administrative data. DrGodly HMS stores its records as R4 resources, so every module speaks the same language."
      />

      <section className="mx-auto w-full max-w-6xl px-5 pb-14">
        <dl className="grid gap-10 md:grid-cols-3">
          {reasons.map((r) => (
            <div key={r.title} className="space-y-2">
              <dt className="text-lg font-semibold">{r.title}</dt>
              <dd className="text-(--dg-muted)">{r.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5">
        <div className="mb-6 max-w-2xl space-y-2">
          <h2 className="text-3xl font-bold">Resources and the modules that use them</h2>
          <p className="text-(--dg-muted)">
            {index.length} resources across the module catalogue. Each name links to its HL7 R4 definition.
          </p>
        </div>

        <ul className="divide-y divide-(--dg-line) border-y border-(--dg-line)">
          {index.map(({ resource, modules }) => (
            <li key={resource} className="grid gap-3 py-4 md:grid-cols-[14rem_1fr] md:gap-8">
              <div>
                <ResourceChip resource={resource} />
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.95rem]">
                {modules.map((m) => (
                  <li key={m.slug}>
                    <Link href={`/modules/${m.slug}`} className="underline decoration-(--dg-line) underline-offset-4 hover:decoration-(--dg-primary)">
                      {m.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
