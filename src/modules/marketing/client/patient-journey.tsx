import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { ModuleSlug } from "@/modules/marketing/entities/modules-data";

type StepKey = "register" | "consult" | "investigate" | "treat" | "bill";

// Structure only: the visible text for each step lives in messages/<locale>/home.json.
const steps: { key: StepKey; modules: ModuleSlug[]; resources: string[] }[] = [
  { key: "register", modules: ["front-office"], resources: ["Patient", "Coverage", "Encounter"] },
  { key: "consult", modules: ["emr-doctors-desk"], resources: ["Condition", "Observation", "ServiceRequest"] },
  { key: "investigate", modules: ["laboratory", "radiology"], resources: ["Specimen", "DiagnosticReport"] },
  { key: "treat", modules: ["pharmacy", "ward-bed-management"], resources: ["MedicationDispense", "Location"] },
  { key: "bill", modules: ["op-ip-billing", "insurance"], resources: ["ChargeItem", "Invoice", "Claim"] },
];

export function PatientJourney() {
  const t = useTranslations("home.journey");
  const tModules = useTranslations("modules");

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-16">
      <div className="mb-10 max-w-2xl space-y-3">
        <h2 className="text-3xl font-bold">{t("title")}</h2>
        <p className="text-(--dg-muted)">{t("intro")}</p>
      </div>

      <ol className="grid gap-px overflow-hidden rounded-xl border border-(--dg-line) bg-(--dg-line) lg:grid-cols-5">
        {steps.map((step, i) => (
          <li key={step.key} className="flex flex-col gap-3 bg-(--dg-surface) p-5">
            <span className="text-sm font-semibold text-(--dg-primary)">{t("step", { number: i + 1 })}</span>
            <h3 className="text-lg font-semibold">{t(`steps.${step.key}.title`)}</h3>
            <p className="text-sm text-(--dg-muted)">{t(`steps.${step.key}.text`)}</p>
            <ul className="mt-auto space-y-1 pt-2 text-sm">
              {step.modules.map((slug) => (
                <li key={slug}>
                  <Link
                    href={`/modules/${slug}`}
                    className="font-medium underline-offset-4 hover:underline"
                  >
                    {tModules(`${slug}.name`)}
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
