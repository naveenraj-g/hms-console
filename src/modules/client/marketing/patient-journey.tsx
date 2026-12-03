import Link from "next/link";
import { getModule } from "@/modules/shared/marketing/modules-data";

const steps = [
  {
    title: "Register",
    text: "The front desk creates the patient and opens the visit.",
    modules: ["front-office"],
    resources: ["Patient", "Coverage", "Encounter"],
  },
  {
    title: "Consult",
    text: "The doctor sees history and results, records the visit and places orders.",
    modules: ["emr-doctors-desk"],
    resources: ["Condition", "Observation", "ServiceRequest"],
  },
  {
    title: "Investigate",
    text: "Labs and imaging pick up the orders and return validated reports.",
    modules: ["laboratory", "radiology"],
    resources: ["Specimen", "DiagnosticReport"],
  },
  {
    title: "Treat",
    text: "Pharmacy dispenses, or the patient is admitted to a bed.",
    modules: ["pharmacy", "ward-bed-management"],
    resources: ["MedicationDispense", "Location"],
  },
  {
    title: "Bill and claim",
    text: "Charges collected during the visit become a bill and, where needed, an insurance claim.",
    modules: ["op-ip-billing", "insurance"],
    resources: ["ChargeItem", "Invoice", "Claim"],
  },
];

export function PatientJourney() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-16">
      <div className="mb-10 max-w-2xl space-y-3">
        <h2 className="text-3xl font-bold">Follow one patient through the hospital</h2>
        <p className="text-(--dg-muted)">
          Each step is a different team and a different module, working on the same record.
        </p>
      </div>

      <ol className="grid gap-px overflow-hidden rounded-xl border border-(--dg-line) bg-(--dg-line) lg:grid-cols-5">
        {steps.map((step, i) => (
          <li key={step.title} className="flex flex-col gap-3 bg-(--dg-surface) p-5">
            <span className="text-sm font-semibold text-(--dg-primary)">Step {i + 1}</span>
            <h3 className="text-lg font-semibold">{step.title}</h3>
            <p className="text-sm text-(--dg-muted)">{step.text}</p>
            <ul className="mt-auto space-y-1 pt-2 text-sm">
              {step.modules.map((slug) => (
                <li key={slug}>
                  <Link href={`/modules/${slug}`} className="font-medium underline-offset-4 hover:underline">
                    {getModule(slug)?.name}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="dg-code text-[0.75rem] text-(--dg-muted)">{step.resources.join(", ")}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
