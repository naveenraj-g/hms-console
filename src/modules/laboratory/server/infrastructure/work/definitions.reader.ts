import "server-only";
import { z } from "zod";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { CODEABLE_CONCEPT } from "@/modules/shared/server/fhir/fragments";
import { CodeableConceptNodeSchema } from "@/modules/shared/server/fhir/nodes";
import type { GraphQLClient, GraphQLOperation } from "@/modules/shared/server/graphql";
import { NEGATIVE_POSITIVE, unitText, type LabAnalyte, type LabDefinition, type LabSampleGuide } from "../../../entities/lab-template";

/**
 * A test's template, read from the clinic's definitions: the ActivityDefinition found by the LOINC code the order carries
 * (identifier `http://loinc.org|<code>`), then the SpecimenDefinition and the ObservationDefinitions it points at, in ONE
 * more request. Templates only: nothing here is written; the real Specimen and Observations are made when the technician saves.
 */
const LOINC = "http://loinc.org";

const Quantity = z.object({ value: z.union([z.number(), z.string()]).nullish(), unit: z.string().nullish() });
const Text = z.object({ text: z.string().nullish() });
const V2_SPECIMEN_TYPE = "http://terminology.hl7.org/CodeSystem/v2-0487";
const SpecimenType = z.object({ text: z.string().nullish(), coding: z.array(z.object({ system: z.string().nullish(), display: z.string().nullish() })).nullish() });

const ActivitySchema = z.object({
  id: z.string(),
  title: z.string().nullish(),
  usage: z.string().nullish(),
  code: CodeableConceptNodeSchema.nullish(),
  specimenRequirement: z.array(z.object({ reference: z.string().nullish() })).nullish(),
  observationResultRequirement: z.array(z.object({ reference: z.string().nullish() })).nullish(),
});

const findActivity = (code: string): GraphQLOperation<{ searchFhirActivityDefinitions: { activityDefinitions: z.infer<typeof ActivitySchema>[] } }> => ({
  name: "FindLabActivityDefinition",
  query: `query FindLabActivityDefinition($params: [FhirSearchParamInput!]) {
    searchFhirActivityDefinitions(params: $params, count: 1, offset: 0) {
      activityDefinitions {
        id title usage code { ${CODEABLE_CONCEPT} }
        specimenRequirement { reference } observationResultRequirement { reference }
      }
    }
  }`,
  variables: { params: [{ name: "identifier", value: `${LOINC}|${code}` }] } as never,
  schema: z.object({ searchFhirActivityDefinitions: z.object({ activityDefinitions: z.array(ActivitySchema) }) }),
});

const SpecimenDefinitionSchema = z.object({
  typeCollected: SpecimenType.nullish(),
  patientPreparation: z.array(Text).nullish(),
  collection: z.array(z.object({ text: z.string().nullish(), coding: z.array(z.object({ display: z.string().nullish() })).nullish() })).nullish(),
  timeAspect: z.string().nullish(),
  typeTested: z
    .array(
      z.object({
        type: SpecimenType.nullish(),
        container: z
          .object({
            type: Text.nullish(),
            cap: Text.nullish(),
            capacity: Quantity.nullish(),
            minimumVolumeQuantity: Quantity.nullish(),
            additive: z.array(z.object({ additiveCodeableConcept: Text.nullish() })).nullish(),
          })
          .nullish(),
        requirement: z.string().nullish(),
        rejectionCriterion: z.array(Text).nullish(),
        handling: z.array(z.object({ temperatureQualifier: Text.nullish(), maxDuration: Quantity.nullish(), instruction: z.string().nullish() })).nullish(),
      }),
    )
    .nullish(),
});
const ObservationDefinitionSchema = z.object({
  code: CodeableConceptNodeSchema.nullish(),
  permittedDataType: z.array(z.string()).nullish(),
  method: Text.nullish(),
  preferredReportName: z.string().nullish(),
  quantitativeDetails: z
    .object({ unit: z.object({ coding: z.array(z.object({ code: z.string().nullish() })).nullish() }).nullish(), decimalPrecision: z.number().nullish() })
    .nullish(),
  qualifiedInterval: z
    .array(
      z.object({
        category: z.string().nullish(),
        gender: z.string().nullish(),
        range: z.object({ low: Quantity.nullish(), high: Quantity.nullish() }).nullish(),
      }),
    )
    .nullish(),
});

const SPECIMEN_FIELDS = `
  typeCollected { text coding { system display } } patientPreparation { text } collection { text coding { display } } timeAspect
  typeTested {
    type { text coding { system display } }
    container { type { text } cap { text } capacity { value unit } minimumVolumeQuantity { value unit } additive { additiveCodeableConcept { text } } }
    requirement rejectionCriterion { text }
    handling { temperatureQualifier { text } maxDuration { value unit } instruction }
  }`;
const OBSERVATION_FIELDS = `
  code { ${CODEABLE_CONCEPT} } permittedDataType method { text } preferredReportName
  quantitativeDetails { unit { coding { code } } decimalPrecision }
  qualifiedInterval { category gender range { low { value unit } high { value unit } } }`;

const idOf = (reference: string | null | undefined, type: string): string | null => {
  const match = reference?.match(new RegExp(`^${type}/(.+)$`));
  return match ? match[1] : null;
};

/** One request for the sample's definition and every result value's definition (aliased `get` calls). */
const loadParts = (specimenId: string | null, observationIds: string[]): GraphQLOperation<Record<string, unknown>> => {
  const variables: Record<string, string> = {};
  const declarations: string[] = [];
  const fields: string[] = [];
  if (specimenId) {
    variables.s = specimenId;
    declarations.push("$s: String!");
    fields.push(`s: getFhirSpecimenDefinition(id: $s) { ${SPECIMEN_FIELDS} }`);
  }
  observationIds.forEach((id, index) => {
    variables[`o${index}`] = id;
    declarations.push(`$o${index}: String!`);
    fields.push(`o${index}: getFhirObservationDefinition(id: $o${index}) { ${OBSERVATION_FIELDS} }`);
  });
  return {
    name: "LoadLabDefinitionParts",
    query: `query LoadLabDefinitionParts(${declarations.join(", ")}) { ${fields.join("\n")} }`,
    variables: variables as never,
    schema: z.record(z.string(), z.unknown()),
  };
};

// -- Mapping -------------------------------------------------------------------------------------------------------

const quantityText = (quantity: z.infer<typeof Quantity> | null | undefined): string =>
  quantity?.value === null || quantity?.value === undefined ? "" : `${quantity.value} ${quantity.unit ?? ""}`.trim();

const DURATION_WORD: Record<string, string> = { h: "hours", d: "days", a: "year", min: "minutes" };
const durationText = (quantity: z.infer<typeof Quantity> | null | undefined): string =>
  quantity?.value === null || quantity?.value === undefined ? "" : `${quantity.value} ${DURATION_WORD[quantity.unit ?? ""] ?? quantity.unit ?? ""}`.trim();

function toGuide(node: z.infer<typeof SpecimenDefinitionSchema>): LabSampleGuide {
  const tested = node.typeTested?.[0];
  const container = tested?.container;
  return {
    // The short name ("Serum") from the HL7 sample-type code, else the definition's own words.
    sampleType: [tested?.type, node.typeCollected].flatMap((type) => [type?.coding?.find((coding) => coding.system === V2_SPECIMEN_TYPE)?.display, type?.text]).find(Boolean) ?? "",
    container: container?.type?.text ?? "",
    additive: (container?.additive ?? []).map((item) => item.additiveCodeableConcept?.text ?? "").find((text) => text && !/^none\b/i.test(text)) ?? "",
    method: node.collection?.[0]?.coding?.[0]?.display ?? node.collection?.[0]?.text ?? "",
    volumeMl: container?.capacity?.value === null || container?.capacity?.value === undefined ? "" : String(container.capacity.value),
    volume: quantityText(container?.capacity),
    minimum: quantityText(container?.minimumVolumeQuantity),
    preparation: node.patientPreparation?.map((item) => item.text ?? "").filter(Boolean) ?? [],
    requirement: tested?.requirement ?? "",
    handling:
      tested?.handling?.map((item) => {
        const lead = [item.temperatureQualifier?.text, item.maxDuration ? `up to ${durationText(item.maxDuration)}` : ""].filter(Boolean).join(", ");
        return item.instruction ? `${lead}: ${item.instruction}` : lead;
      }) ?? [],
    rejection: tested?.rejectionCriterion?.map((item) => item.text ?? "").filter(Boolean) ?? [],
    timing: node.timeAspect ?? "",
  };
}

const numberOf = (quantity: z.infer<typeof Quantity> | null | undefined): number | null => {
  if (quantity?.value === null || quantity?.value === undefined) return null;
  const parsed = Number(quantity.value);
  return Number.isFinite(parsed) ? parsed : null;
};

function toAnalyte(node: z.infer<typeof ObservationDefinitionSchema>): LabAnalyte | null {
  const name = node.preferredReportName ?? node.code?.text;
  if (!name) return null;
  const type = node.permittedDataType?.[0];
  const kind: LabAnalyte["kind"] = type === "Quantity" ? "number" : type === "CodeableConcept" ? "choice" : "text";
  return {
    name,
    code: node.code?.coding?.find((coding) => coding.system === LOINC)?.code ?? "",
    kind,
    unit: unitText(node.quantitativeDetails?.unit?.coding?.[0]?.code ?? ""),
    decimals: node.quantitativeDetails?.decimalPrecision ?? null,
    ranges: (node.qualifiedInterval ?? [])
      .filter((interval) => (interval.category ?? "reference") === "reference")
      .map((interval) => ({
        gender: interval.gender === "male" || interval.gender === "female" ? interval.gender : "",
        low: numberOf(interval.range?.low),
        high: numberOf(interval.range?.high),
      })),
    choices: kind === "choice" ? NEGATIVE_POSITIVE : [],
    method: node.method?.text ?? "",
  };
}

export interface LabTemplate {
  definition: LabDefinition;
  guide: LabSampleGuide | null;
  analytes: LabAnalyte[];
}

/** The template for an order's LOINC code, or null when the clinic has no definition for it. */
export async function readTemplate(gateway: GraphQLClient, actor: Actor, code: string): Promise<LabTemplate | null> {
  const found = await gateway.execute(findActivity(code), actor);
  const activity = found.searchFhirActivityDefinitions.activityDefinitions[0];
  if (!activity) return null;

  const specimenId = idOf(activity.specimenRequirement?.[0]?.reference, "SpecimenDefinition");
  const observationIds = (activity.observationResultRequirement ?? []).flatMap((item) => idOf(item.reference, "ObservationDefinition") ?? []);
  const parts = specimenId || observationIds.length > 0 ? await gateway.execute(loadParts(specimenId, observationIds), actor) : {};

  const specimen = specimenId ? SpecimenDefinitionSchema.nullish().parse(parts.s) : null;
  const analytes = observationIds.flatMap((_, index) => {
    const node = ObservationDefinitionSchema.nullish().parse(parts[`o${index}`]);
    const analyte = node ? toAnalyte(node) : null;
    return analyte ? [analyte] : [];
  });
  const coding = activity.code?.coding?.find((item) => item.system === LOINC);
  return {
    definition: { id: activity.id, title: activity.title ?? "", usage: activity.usage ?? "", code, officialName: coding?.display ?? "" },
    guide: specimen ? toGuide(specimen) : null,
    analytes,
  };
}
