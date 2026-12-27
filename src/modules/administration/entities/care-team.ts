import type { CodeableConcept, Identifier, Reference } from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * A FHIR R4 CareTeam (the people and organisations planning to look after a patient or group) as the
 * application sees it. Read-only for now: the list and quick view exist, the create and edit forms are
 * still to be built (copy the specimen definitions: `entities`, `actions`, `client/<resource>/forms`).
 */
export interface CareTeam {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
  /** FHIR `proposed | active | suspended | inactive | entered-in-error`, or empty. */
  status: string;
  name: string;
  /** What kind of team this is. */
  category: CodeableConcept[];
  /** The patient or group the team looks after. */
  subject: Reference;
  period: { start: string; end: string };
  participants: CareTeamParticipant[];
  reasons: CodeableConcept[];
  managingOrganization: Reference[];
  identifier: Identifier[];
}

export interface CareTeamParticipant {
  /** Role names, for example "Nurse". */
  roles: string[];
  member: Reference;
  onBehalfOf: Reference;
}

export const CARE_TEAM_STATUSES = ["proposed", "active", "suspended", "inactive", "entered-in-error"] as const;
export type CareTeamStatus = (typeof CARE_TEAM_STATUSES)[number];
export const isCareTeamStatus = (value: string): value is CareTeamStatus =>
  (CARE_TEAM_STATUSES as readonly string[]).includes(value);

/** One row of the Care teams table: plain strings and counts the UI renders directly. */
export interface CareTeamRow {
  id: string;
  name: string;
  status: string;
  category: string;
  subject: string;
  participantCount: number;
  lastUpdated: string;
}

/** The URL query of the care teams table. */
export const careTeamsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["lastUpdated"],
  filterableColumns: [],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;
