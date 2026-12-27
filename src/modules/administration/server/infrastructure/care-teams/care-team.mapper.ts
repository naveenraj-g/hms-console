import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import { codeableConceptFromFhir, identifierFromFhir } from "@/modules/shared/server/fhir/mappers";
import type { CareTeam } from "../../../entities/care-team";
import type { ListCareTeamsQuery } from "../../domain/care-teams.service";
import type { CareTeamNode } from "./care-team.documents";

/** FHIR R4 CareTeam -> our CareTeam. All FHIR knowledge lives here. */

const conceptLabel = (concept: CodeableConcept) =>
  concept.text || concept.coding[0]?.display || concept.coding[0]?.code || "";

const reference = (node?: { reference?: string | null; display?: string | null } | null) => ({
  reference: node?.reference ?? "",
  display: node?.display ?? "",
});

export function toCareTeam(node: CareTeamNode): CareTeam {
  return {
    id: node.id,
    lastUpdated: node.meta?.lastUpdated ?? undefined,
    status: node.status ?? "",
    name: node.name ?? "",
    category: (node.category ?? []).map(codeableConceptFromFhir),
    subject: reference(node.subject),
    period: { start: node.period?.start ?? "", end: node.period?.end ?? "" },
    participants: (node.participant ?? []).map((participant) => ({
      roles: (participant.role ?? []).map((role) => conceptLabel(codeableConceptFromFhir(role))).filter(Boolean),
      member: reference(participant.member),
      onBehalfOf: reference(participant.onBehalfOf),
    })),
    reasons: (node.reasonCode ?? []).map(codeableConceptFromFhir),
    managingOrganization: (node.managingOrganization ?? []).map(reference),
    identifier: (node.identifier ?? []).map(identifierFromFhir),
  };
}

export function toFhirSort(sort: ListCareTeamsQuery["sort"]): string {
  return sort && !sort.desc ? "_lastUpdated" : "-_lastUpdated";
}
