import { z } from "zod";
import {
  CodeableConceptSchema,
  IdentifierSchema,
  ReferenceSchema,
  emptyCodeableConcept,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * An ActivityDefinition (a master template for a lab test, imaging scan, or clinical procedure) as the
 * application sees it. FHIR knowledge lives in the mapper, not here.
 */
export type ActivityDefinition = TActivityDefinitionForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** One row in the ActivityDefinitions table: plain strings and counts the UI renders directly. */
export interface ActivityDefinitionRow {
  id: string;
  title: string;
  code: string;
  kind: string;
  status: ActivityStatus;
  specimenCount: number;
  observationCount: number;
  lastUpdated: string;
}

/** FHIR R4 `PublicationStatus` codes for `ActivityDefinition.status`. */
export const ACTIVITY_STATUSES = ["draft", "active", "retired", "unknown"] as const;
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

/** Common FHIR R4 `RequestResourceType` codes for `ActivityDefinition.kind`. */
export const ACTIVITY_KINDS = [
  "ServiceRequest",
  "MedicationRequest",
  "Appointment",
  "Task",
  "SupplyRequest",
  "NutritionOrder",
  "CommunicationRequest",
] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

/** FHIR R4 `RequestIntent` codes for `ActivityDefinition.intent`. */
export const ACTIVITY_INTENTS = [
  "proposal",
  "plan",
  "directive",
  "order",
  "original-order",
  "reflex-order",
  "filler-order",
  "instance-order",
  "option",
] as const;
export type ActivityIntent = (typeof ACTIVITY_INTENTS)[number];

/** FHIR R4 `RequestPriority` codes for `ActivityDefinition.priority`. */
export const ACTIVITY_PRIORITIES = ["routine", "urgent", "asap", "stat"] as const;
export type ActivityPriority = (typeof ACTIVITY_PRIORITIES)[number];

/** The URL query of the activity definitions table. */
export const activityDefinitionsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["title", "name", "lastUpdated"],
  filterableColumns: ["status"],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

/**
 * The create and edit form, shared by the browser form and the server action. Covers FHIR R4 `ActivityDefinition`.
 */
export const ActivityDefinitionFormSchema = z.object({
  title: z.string().trim().min(1).max(200),
  name: z.string().trim().max(120),
  subtitle: z.string().trim().max(200),
  status: z.enum(ACTIVITY_STATUSES),
  experimental: z.boolean(),
  code: CodeableConceptSchema,
  kind: z.enum(["", ...ACTIVITY_KINDS]),
  intent: z.enum(["", ...ACTIVITY_INTENTS]),
  priority: z.enum(["", ...ACTIVITY_PRIORITIES]),
  doNotPerform: z.boolean(),
  description: z.string().trim().max(2000),
  usage: z.string().trim().max(2000),
  purpose: z.string().trim().max(2000),
  specimenRequirement: z.array(ReferenceSchema).max(20),
  observationResultRequirement: z.array(ReferenceSchema).max(50),
  location: ReferenceSchema,
  bodySite: z.array(CodeableConceptSchema).max(20),
  topic: z.array(CodeableConceptSchema).max(20),
  url: z.string().trim().max(300),
  version: z.string().trim().max(50),
  publisher: z.string().trim().max(200),
  copyright: z.string().trim().max(1000),
  identifiers: z.array(IdentifierSchema).max(20),
});
export type TActivityDefinitionForm = z.infer<typeof ActivityDefinitionFormSchema>;

/** What an ActivityDefinition id looks like (FHIR `id`); checked before an id is put in a request or a page. */
export const ACTIVITY_DEFINITION_ID = /^[A-Za-z0-9\-.]{1,64}$/;

export const ActivityDefinitionUpdateSchema = ActivityDefinitionFormSchema.extend({
  id: z.string().regex(ACTIVITY_DEFINITION_ID),
});
export type TActivityDefinitionUpdate = z.infer<typeof ActivityDefinitionUpdateSchema>;

/** A new ActivityDefinition: active ServiceRequest order by default, fresh arrays. */
export const emptyActivityDefinitionForm = (): TActivityDefinitionForm => ({
  title: "",
  name: "",
  subtitle: "",
  status: "active",
  experimental: false,
  code: emptyCodeableConcept(),
  kind: "ServiceRequest",
  intent: "order",
  priority: "routine",
  doNotPerform: false,
  description: "",
  usage: "",
  purpose: "",
  specimenRequirement: [],
  observationResultRequirement: [],
  location: emptyReference(),
  bodySite: [],
  topic: [],
  url: "",
  version: "",
  publisher: "",
  copyright: "",
  identifiers: [],
});
