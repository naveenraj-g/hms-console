import { compact, stripNulls, type Reference } from "@/modules/shared/entities/fhir";
import {
  codeableConceptFromFhir,
  codeableConceptToFhir,
  contactPointFromFhir,
  contactPointToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
} from "@/modules/shared/server/fhir/mappers";
import {
  isDeviceNameType,
  type DeviceDefinition,
  type TDeviceDefinitionForm,
} from "../../../entities/device-definition";
import type { ListDeviceDefinitionsQuery } from "../../domain/device-definitions.service";
import type { DeviceDefinitionNode } from "./device-definition.documents";

/** FHIR R4 DeviceDefinition <-> our DeviceDefinition. All FHIR knowledge lives here. */

const referenceFromFhir = (node?: { reference?: string | null; display?: string | null } | null): Reference => ({
  reference: node?.reference ?? "",
  display: node?.display ?? "",
});

const referenceToFhir = (ref: Reference): Record<string, unknown> | undefined =>
  compact({
    reference: ref.reference || undefined,
    display: ref.display || undefined,
  });

export function toDeviceDefinition(raw: DeviceDefinitionNode): DeviceDefinition {
  const node = stripNulls(raw);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    deviceName: (node.deviceName ?? []).map((d) => ({
      name: d.name ?? "",
      type: d.type && isDeviceNameType(d.type) ? d.type : "user-friendly-name",
    })),
    type: codeableConceptFromFhir(node.type),
    manufacturerString: node.manufacturerString ?? "",
    manufacturerReference: referenceFromFhir(node.manufacturerReference),
    modelNumber: node.modelNumber ?? "",
    version: (node.version ?? []).filter(Boolean),
    owner: referenceFromFhir(node.owner),
    parentDevice: referenceFromFhir(node.parentDevice),
    specialization: (node.specialization ?? []).map((s) => ({
      systemType: s.systemType ?? "",
      version: s.version ?? "",
    })),
    capability: (node.capability ?? []).map((c) => ({
      type: codeableConceptFromFhir(c.type),
      description: (c.description ?? []).map(codeableConceptFromFhir),
    })),
    safety: (node.safety ?? []).map(codeableConceptFromFhir),
    udiDeviceIdentifier: (node.udiDeviceIdentifier ?? []).map((u) => ({
      deviceIdentifier: u.deviceIdentifier ?? "",
      issuer: u.issuer ?? "",
      jurisdiction: u.jurisdiction ?? "",
    })),
    contact: (node.contact ?? []).map(contactPointFromFhir),
    onlineInformation: node.onlineInformation ?? "",
    url: node.url ?? "",
    note: (node.note ?? [])
      .map((n) => n.text)
      .filter(Boolean)
      .join("\n\n"),
    identifier: (node.identifier ?? []).map(identifierFromFhir),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TDeviceDefinitionForm): Record<string, unknown> {
  const manufacturerRef = referenceToFhir(form.manufacturerReference);
  return compact({
    deviceName: listToFhir(form.deviceName, (d) =>
      compact({
        name: d.name || undefined,
        type: d.type || undefined,
      }),
    ),
    type: codeableConceptToFhir(form.type),
    manufacturerReference: manufacturerRef,
    manufacturerString: manufacturerRef ? undefined : form.manufacturerString || undefined,
    modelNumber: form.modelNumber || undefined,
    version: form.version.length > 0 ? form.version : undefined,
    owner: referenceToFhir(form.owner),
    parentDevice: referenceToFhir(form.parentDevice),
    specialization: listToFhir(form.specialization, (s) =>
      compact({
        systemType: s.systemType || undefined,
        version: s.version || undefined,
      }),
    ),
    capability: listToFhir(form.capability, (c) =>
      compact({
        type: codeableConceptToFhir(c.type),
        description: listToFhir(c.description, codeableConceptToFhir),
      }),
    ),
    safety: listToFhir(form.safety, codeableConceptToFhir),
    udiDeviceIdentifier: listToFhir(form.udiDeviceIdentifier, (u) =>
      compact({
        deviceIdentifier: u.deviceIdentifier || undefined,
        issuer: u.issuer || undefined,
        jurisdiction: u.jurisdiction || undefined,
      }),
    ),
    contact: listToFhir(form.contact, contactPointToFhir),
    onlineInformation: form.onlineInformation || undefined,
    url: form.url || undefined,
    note: form.note ? [{ text: form.note }] : undefined,
    identifier: listToFhir(form.identifier, identifierToFhir),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = [
  "deviceName",
  "type",
  "manufacturerString",
  "manufacturerReference",
  "modelNumber",
  "version",
  "owner",
  "parentDevice",
  "specialization",
  "capability",
  "safety",
  "udiDeviceIdentifier",
  "contact",
  "onlineInformation",
  "url",
  "note",
  "identifier",
] as const;

export const toFhirInput = (form: TDeviceDefinitionForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TDeviceDefinitionForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

export function toFhirSort(sort: ListDeviceDefinitionsQuery["sort"]): string {
  return sort && !sort.desc ? "_lastUpdated" : "-_lastUpdated";
}
