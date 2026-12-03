import { fhirSpecUrl } from "@/modules/shared/marketing/modules-data";

/** FHIR resource name, linked to its HL7 R4 definition. */
export function ResourceChip({ resource }: { resource: string }) {
  return (
    <a
      href={fhirSpecUrl(resource)}
      target="_blank"
      rel="noreferrer"
      className="dg-code inline-flex items-center rounded-md border border-(--dg-line) bg-(--dg-surface) px-2.5 py-1 hover:border-(--dg-primary)"
      title={`${resource} in the HL7 FHIR R4 specification`}
    >
      {resource}
    </a>
  );
}
