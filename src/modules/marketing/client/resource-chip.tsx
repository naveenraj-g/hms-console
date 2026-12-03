import { useTranslations } from "next-intl";
import { fhirSpecUrl } from "@/modules/marketing/entities/modules-data";

/** FHIR resource name, linked to its HL7 R4 definition. The name itself is never translated. */
export function ResourceChip({ resource }: { resource: string }) {
  const t = useTranslations("fhir");

  return (
    <a
      href={fhirSpecUrl(resource)}
      target="_blank"
      rel="noreferrer"
      className="dg-code inline-flex items-center rounded-md border border-(--dg-line) bg-(--dg-surface) px-2.5 py-1 hover:border-(--dg-primary)"
      title={t("resourceTitle", { resource })}
    >
      {resource}
    </a>
  );
}
