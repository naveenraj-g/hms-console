import { z } from "zod";
import {
  CodeableConceptSchema,
  IdentifierSchema,
  ReferenceSchema,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

export const CARE_TEAM_STATUSES = ["proposed", "active", "suspended", "inactive", "entered-in-error"] as const;
export type CareTeamStatus = (typeof CARE_TEAM_STATUSES)[number];
export const isCareTeamStatus = (value: string): value is CareTeamStatus =>
  (CARE_TEAM_STATUSES as readonly string[]).includes(value);

export const CareTeamPeriodSchema = z.object({
  start: z.string().trim().max(40),
  end: z.string().trim().max(40),
});

export const CareTeamParticipantSchema = z.object({
  role: z.array(CodeableConceptSchema).max(10),
  member: ReferenceSchema,
  onBehalfOf: ReferenceSchema,
  period: CareTeamPeriodSchema,
});
export type CareTeamParticipant = z.infer<typeof CareTeamParticipantSchema>;

/**
 * The create and edit form, shared by the browser form and the server action. Covers FHIR R4 `CareTeam`.
 */
export const CareTeamFormSchema = z.object({
  status: z.enum(["", ...CARE_TEAM_STATUSES]),
  name: z.string().trim().min(1).max(200),
  category: z.array(CodeableConceptSchema).max(20),
  subject: ReferenceSchema,
  period: CareTeamPeriodSchema,
  participants: z.array(CareTeamParticipantSchema).max(50),
  reasons: z.array(CodeableConceptSchema).max(20),
  managingOrganization: z.array(ReferenceSchema).max(20),
  identifier: z.array(IdentifierSchema).max(20),
});
export type TCareTeamForm = z.infer<typeof CareTeamFormSchema>;

export const CareTeamUpdateSchema = CareTeamFormSchema.extend({
  id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/),
});
export type TCareTeamUpdate = z.infer<typeof CareTeamUpdateSchema>;

/** A FHIR R4 CareTeam as the application sees it. */
export type CareTeam = TCareTeamForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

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
  filterableColumns: ["status"],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

export const emptyCareTeamParticipant = (): CareTeamParticipant => ({
  role: [],
  member: emptyReference(),
  onBehalfOf: emptyReference(),
  period: { start: "", end: "" },
});

/** A new CareTeam: active by default, fresh arrays. */
export const emptyCareTeamForm = (): TCareTeamForm => ({
  status: "active",
  name: "",
  category: [],
  subject: emptyReference(),
  period: { start: "", end: "" },
  participants: [],
  reasons: [],
  managingOrganization: [],
  identifier: [],
});

export function careTeamParticipantRoles(participant: CareTeamParticipant): string[] {
  return participant.role
    .map(
      (c) =>
        c.text ||
        c.coding.find((item) => item.display)?.display ||
        c.coding.find((item) => item.code)?.code ||
        "",
    )
    .filter(Boolean);
}
