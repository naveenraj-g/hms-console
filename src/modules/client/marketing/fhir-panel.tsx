import { CapMarker } from "./cap-marker";
import { categories } from "@/modules/shared/marketing/modules-data";

const cap = (id: string) => categories.find((c) => c.id === id)!.cap;

/**
 * Hero artefact: one FHIR Encounter, and the modules that read or write it.
 * The JSON is an illustrative example, not live data.
 */
export function FhirPanel() {
  const readers = [
    { name: "Ward & bed management", cap: cap("inpatient") },
    { name: "Pharmacy", cap: cap("inpatient") },
    { name: "Laboratory", cap: cap("clinical") },
    { name: "OP / IP billing", cap: cap("billing") },
  ];

  return (
    <figure className="overflow-hidden rounded-xl border border-(--dg-panel) bg-(--dg-panel) text-[#e6f1ef]">
      <figcaption className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-2.5 text-xs text-[#9fc0bb]">
        <span className="dg-code">GET /Encounter/enc-2041</span>
        <span>Example resource</span>
      </figcaption>

      <pre className="dg-code overflow-x-auto px-4 py-4" tabIndex={0} aria-label="Example FHIR Encounter resource">
        <code>
          <span className="block">{"{"}</span>
          <Line k="resourceType" v={'"Encounter"'} />
          <Line k="id" v={'"enc-2041"'} />
          <Line k="status" v={'"in-progress"'} />
          <Line k="class" v={'{ "code": "IMP" }'} />
          <Line k="subject" v={'{ "reference": "Patient/pt-118" }'} />
          <Line k="location" v={'[{ "location": { "reference": "Location/bed-12" } }]'} />
          <Line k="serviceProvider" v={'{ "reference": "Organization/drgodly" }'} last />
          <span className="block">{"}"}</span>
        </code>
      </pre>

      <div className="border-t border-white/10 px-4 py-4">
        <p className="mb-3 text-sm text-[#9fc0bb]">Read and updated by</p>
        <ul className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {readers.map((r) => (
            <li key={r.name} className="flex items-center gap-2.5">
              <CapMarker color={r.cap} />
              {r.name}
            </li>
          ))}
        </ul>
      </div>
    </figure>
  );
}

function Line({ k, v, last = false }: { k: string; v: string; last?: boolean }) {
  return (
    <span className="block whitespace-pre">
      {"  "}
      <span className="text-[#8fd3cc]">&quot;{k}&quot;</span>
      {": "}
      <span className="text-[#f0d58a]">{v}</span>
      {last ? "" : ","}
    </span>
  );
}
