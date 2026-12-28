import { compact, stripNulls, type Reference } from "@/modules/shared/entities/fhir";
import {
  codeableConceptFromFhir,
  codeableConceptToFhir,
  identifierFromFhir,
  identifierToFhir,
  listToFhir,
} from "@/modules/shared/server/fhir/mappers";
import { isCareTeamStatus, type CareTeam, type TCareTeamForm } from "../../../entities/care-team";
import type { ListCareTeamsQuery } from "../../domain/care-teams.service";
import type { CareTeamNode } from "./care-team.documents";

/** FHIR R4 CareTeam <-> our CareTeam. All FHIR knowledge lives here. */

const referenceFromFhir = (node?: { reference?: string | null; display?: string | null } | null): Reference => ({
  reference: node?.reference ?? "",
  display: node?.display ?? "",
});

const referenceToFhir = (ref: Reference): Record<string, unknown> | undefined =>
  compact({
    reference: ref.reference || undefined,
    display: ref.display || undefined,
  });

const periodToFhir = (p: { start: string; end: string }): Record<string, unknown> | undefined =>
  compact({
    start: p.start || undefined,
    end: p.end || undefined,
  });

export function toCareTeam(raw: CareTeamNode): CareTeam {
  const node = stripNulls(raw);
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    status: node.status && isCareTeamStatus(node.status) ? node.status : "",
    name: node.name ?? "",
    category: (node.category ?? []).map(codeableConceptFromFhir),
    subject: referenceFromFhir(node.subject),
    period: { start: node.period?.start ?? "", end: node.period?.end ?? "" },
    participants: (node.participant ?? []).map((participant) => ({
      role: (participant.role ?? []).map(codeableConceptFromFhir),
      member: referenceFromFhir(participant.member),
      onBehalfOf: referenceFromFhir(participant.onBehalfOf),
      period: { start: participant.period?.start ?? "", end: participant.period?.end ?? "" },
    })),
    reasons: (node.reasonCode ?? []).map(codeableConceptFromFhir),
    managingOrganization: (node.managingOrganization ?? []).map(referenceFromFhir),
    identifier: (node.identifier ?? []).map(identifierFromFhir),
  };
}

/** Only the filled-in FHIR elements (a FHIR server refuses empty strings, lists and objects). */
function toFhirElements(form: TCareTeamForm): Record<string, unknown> {
  return compact({
    status: form.status || undefined,
    name: form.name,
    category: listToFhir(form.category, codeableConceptToFhir),
    subject: referenceToFhir(form.subject),
    period: periodToFhir(form.period),
    participant: listToFhir(form.participants, (p) =>
      compact({
        role: listToFhir(p.role, codeableConceptToFhir),
        member: referenceToFhir(p.member),
        onBehalfOf: referenceToFhir(p.onBehalfOf),
        period: periodToFhir(p.period),
      }),
    ),
    reasonCode: listToFhir(form.reasons, codeableConceptToFhir),
    managingOrganization: listToFhir(form.managingOrganization, referenceToFhir),
    identifier: listToFhir(form.identifier, identifierToFhir),
  }) as Record<string, unknown>;
}

const EDITABLE_ELEMENTS = [
  "status",
  "name",
  "category",
  "subject",
  "period",
  "participant",
  "reasonCode",
  "managingOrganization",
  "identifier",
] as const;

export const toFhirInput = (form: TCareTeamForm): Record<string, unknown> => toFhirElements(form);

/** A merge-patch: every edited element is sent, and the ones now empty as `null`, which removes them. */
export function toFhirPatch(form: TCareTeamForm): Record<string, unknown> {
  const elements = toFhirElements(form);
  return Object.fromEntries(EDITABLE_ELEMENTS.map((key) => [key, elements[key] ?? null]));
}

export function toFhirSort(sort: ListCareTeamsQuery["sort"]): string {
  return sort && !sort.desc ? "_lastUpdated" : "-_lastUpdated";
}
