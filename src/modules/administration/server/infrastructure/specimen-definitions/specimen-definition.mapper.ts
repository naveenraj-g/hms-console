import { compact, emptyIdentifier, stripNulls } from "@/modules/shared/entities/fhir";
import {
  codeableConceptFromFhir,
  codeableConceptToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
} from "@/modules/shared/server/fhir/mappers";
import {
  SPECIMEN_PREFERENCES,
  type SpecimenDefinition,
  type SpecimenPreference,
  type SpecimenQuantityForm,
  type SpecimenRangeForm,
  type TSpecimenDefinitionForm,
} from "../../../entities/specimen-definition";
import type { ListSpecimenDefinitionsQuery } from "../../domain/specimen-definitions.service";
import type { SpecimenDefinitionNode } from "./specimen-definition.documents";

/** FHIR R4 SpecimenDefinition <-> our SpecimenDefinition. All FHIR knowledge lives here. */

const isPreference = (value?: string | null): value is SpecimenPreference =>
  Boolean(value && (SPECIMEN_PREFERENCES as readonly string[]).includes(value));

const quantityFromFhir = (
  q?: { value?: number | string | null; unit?: string | null; system?: string | null; code?: string | null } | null,
): SpecimenQuantityForm => ({
  value: q?.value !== undefined && q?.value !== null ? String(q.value) : "",
  unit: q?.unit ?? "",
  system: q?.system ?? "",
  code: q?.code ?? "",
});

const quantityToFhir = (q: SpecimenQuantityForm) => {
  const num = q.value ? Number(q.value) : undefined;
  return compact({
    value: num !== undefined && !Number.isNaN(num) ? num : undefined,
    unit: q.unit,
    system: q.system,
    code: q.code,
  });
};

const rangeFromFhir = (
  r?: { low?: Parameters<typeof quantityFromFhir>[0]; high?: Parameters<typeof quantityFromFhir>[0] } | null,
): SpecimenRangeForm => ({
  low: quantityFromFhir(r?.low),
  high: quantityFromFhir(r?.high),
});

const rangeToFhir = (r: SpecimenRangeForm) =>
  compact({
    low: quantityToFhir(r.low),
    high: quantityToFhir(r.high),
  });

/** From a FHIR SpecimenDefinition to our model. Missing values become empty, never `null`. */
export function toSpecimenDefinition(raw: SpecimenDefinitionNode): SpecimenDefinition {
  const node = stripNulls(raw);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    identifier: node.identifier ? identifierFromFhir(node.identifier) : emptyIdentifier(),
    typeCollected: codeableConceptFromFhir(node.typeCollected),
    patientPreparation: (node.patientPreparation ?? []).map(codeableConceptFromFhir),
    timeAspect: node.timeAspect ?? "",
    collection: (node.collection ?? []).map(codeableConceptFromFhir),
    typeTested: (node.typeTested ?? []).map((row) => ({
      isDerived: row.isDerived ?? false,
      type: codeableConceptFromFhir(row.type),
      preference: isPreference(row.preference) ? row.preference : "preferred",
      container: {
        material: codeableConceptFromFhir(row.container?.material),
        type: codeableConceptFromFhir(row.container?.type),
        cap: codeableConceptFromFhir(row.container?.cap),
        description: row.container?.description ?? "",
        capacity: quantityFromFhir(row.container?.capacity),
        minimumVolumeQuantity: quantityFromFhir(row.container?.minimumVolumeQuantity),
        minimumVolumeString: row.container?.minimumVolumeString ?? "",
        additive: (row.container?.additive ?? []).map((a) => ({
          additiveCodeableConcept: codeableConceptFromFhir(a.additiveCodeableConcept),
        })),
        preparation: row.container?.preparation ?? "",
      },
      requirement: row.requirement ?? "",
      retentionTime: quantityFromFhir(row.retentionTime),
      rejectionCriterion: (row.rejectionCriterion ?? []).map(codeableConceptFromFhir),
      handling: (row.handling ?? []).map((h) => ({
        temperatureQualifier: codeableConceptFromFhir(h.temperatureQualifier),
        temperatureRange: rangeFromFhir(h.temperatureRange),
        maxDuration: quantityFromFhir(h.maxDuration),
        instruction: h.instruction ?? "",
      })),
    })),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TSpecimenDefinitionForm): Record<string, unknown> {
  return compact({
    identifier: form.identifier.value ? identifierToFhir(form.identifier) : undefined,
    typeCollected: codeableConceptToFhir(form.typeCollected),
    patientPreparation: listToFhir(form.patientPreparation, codeableConceptToFhir),
    timeAspect: form.timeAspect,
    collection: listToFhir(form.collection, codeableConceptToFhir),
    typeTested: listToFhir(form.typeTested, (row) =>
      compact({
        isDerived: row.isDerived ? true : undefined,
        type: codeableConceptToFhir(row.type),
        preference: row.preference,
        container: compact({
          material: codeableConceptToFhir(row.container.material),
          type: codeableConceptToFhir(row.container.type),
          cap: codeableConceptToFhir(row.container.cap),
          description: row.container.description,
          capacity: quantityToFhir(row.container.capacity),
          minimumVolumeQuantity: row.container.minimumVolumeString
            ? undefined
            : quantityToFhir(row.container.minimumVolumeQuantity),
          minimumVolumeString: row.container.minimumVolumeString,
          additive: listToFhir(row.container.additive, (a) =>
            compact({ additiveCodeableConcept: codeableConceptToFhir(a.additiveCodeableConcept) }),
          ),
          preparation: row.container.preparation,
        }),
        requirement: row.requirement,
        retentionTime: quantityToFhir(row.retentionTime),
        rejectionCriterion: listToFhir(row.rejectionCriterion, codeableConceptToFhir),
        handling: listToFhir(row.handling, (h) =>
          compact({
            temperatureQualifier: codeableConceptToFhir(h.temperatureQualifier),
            temperatureRange: rangeToFhir(h.temperatureRange),
            maxDuration: quantityToFhir(h.maxDuration),
            instruction: h.instruction,
          }),
        ),
      }),
    ),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = [
  "identifier",
  "typeCollected",
  "patientPreparation",
  "timeAspect",
  "collection",
  "typeTested",
] as const;

export const toFhirInput = (form: TSpecimenDefinitionForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TSpecimenDefinitionForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

/** FHIR `_sort` value for our sort rule. */
export function toFhirSort(sort: ListSpecimenDefinitionsQuery["sort"]): string | undefined {
  if (!sort) return "-_lastUpdated";
  return sort.desc ? "-_lastUpdated" : "_lastUpdated";
}

