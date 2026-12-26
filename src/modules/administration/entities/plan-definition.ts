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
 * A PlanDefinition (a clinical protocol, order set, or care plan template) as the application sees it.
 * FHIR knowledge lives in the mapper, not here.
 */
export type PlanDefinition = TPlanDefinitionForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** One row in the PlanDefinitions table: plain strings and counts the UI renders directly. */
export interface PlanDefinitionRow {
  id: string;
  title: string;
  type: string;
  actionCount: number;
  goalCount: number;
  status: PlanDefinitionStatus;
  lastUpdated: string;
}

/** FHIR `PublicationStatus` codes for `PlanDefinition.status`. */
export const PLAN_STATUSES = ["draft", "active", "retired", "unknown"] as const;
export type PlanDefinitionStatus = (typeof PLAN_STATUSES)[number];

/** Standard FHIR `PlanDefinitionType` codes. */
export const PLAN_TYPES = ["order-set", "clinical-protocol", "eca-rule", "workflow-definition"] as const;
export type PlanDefinitionType = (typeof PLAN_TYPES)[number];

/** FHIR `RequestPriority` codes for `PlanDefinition.action.priority`. */
export const PLAN_PRIORITIES = ["routine", "urgent", "asap", "stat"] as const;
export type PlanActionPriority = (typeof PLAN_PRIORITIES)[number];

export const PLAN_GROUPING_BEHAVIORS = ["visual-group", "logical-group", "sentence-group"] as const;
export const PLAN_SELECTION_BEHAVIORS = [
  "any",
  "all",
  "all-or-none",
  "exactly-one",
  "at-most-one",
  "one-or-more",
] as const;
export const PLAN_REQUIRED_BEHAVIORS = ["must", "could", "must-unless-documented"] as const;
export const PLAN_PRECHECK_BEHAVIORS = ["yes", "no"] as const;
export const PLAN_CARDINALITY_BEHAVIORS = ["single", "multiple"] as const;

/** The URL query of the plan definitions table. */
export const planDefinitionsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["title", "name", "lastUpdated"],
  filterableColumns: ["status"],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

const hasConcept = (c: z.infer<typeof CodeableConceptSchema>): boolean =>
  Boolean(c.text.trim() || c.coding.some((item) => Boolean(item.code || item.display || item.system)));

/**
 * Elements of an action or goal that the form does not show (timing, conditions, sub-actions, targets...). They travel
 * with the row, untouched, so that saving never removes them (a merge-patch replaces the whole list).
 */
const ExtraSchema = z.record(z.string(), z.unknown());

export const PlanGoalSchema = z
  .object({
    category: CodeableConceptSchema,
    description: CodeableConceptSchema,
    priority: CodeableConceptSchema,
    extra: ExtraSchema,
  })
  .refine((g) => !(hasConcept(g.category) || hasConcept(g.priority)) || hasConcept(g.description), {
    message: "Goal description is required when category or priority is set",
    path: ["description"],
  });
export type PlanGoalForm = z.infer<typeof PlanGoalSchema>;

export const PlanActionSchema = z.object({
  title: z.string().trim().max(200),
  description: z.string().trim().max(1000),
  code: z.array(CodeableConceptSchema).max(20),
  priority: z.enum(["", ...PLAN_PRIORITIES]),
  groupingBehavior: z.enum(["", ...PLAN_GROUPING_BEHAVIORS]),
  selectionBehavior: z.enum(["", ...PLAN_SELECTION_BEHAVIORS]),
  requiredBehavior: z.enum(["", ...PLAN_REQUIRED_BEHAVIORS]),
  precheckBehavior: z.enum(["", ...PLAN_PRECHECK_BEHAVIORS]),
  cardinalityBehavior: z.enum(["", ...PLAN_CARDINALITY_BEHAVIORS]),
  /** The test or scan the action orders: `reference` is the activity definition's canonical URL (FHIR `definitionCanonical`). */
  definition: ReferenceSchema,
  extra: ExtraSchema,
});
export type PlanActionForm = z.infer<typeof PlanActionSchema>;

/**
 * The create and edit form, shared by the browser form and the server action. Covers FHIR `PlanDefinition`.
 */
export const PlanDefinitionFormSchema = z.object({
  title: z.string().trim().min(1).max(200),
  /** A machine-friendly name (FHIR: usable as an identifier): letters, digits and underscores, starting with a letter. */
  name: z.string().trim().max(120).regex(/^$|^[A-Za-z][A-Za-z0-9_]*$/, "validation.invalidFormat"),
  subtitle: z.string().trim().max(200),
  status: z.enum(PLAN_STATUSES),
  type: z.enum(["", ...PLAN_TYPES]),
  /** The address that names this plan: an absolute URL or URN, such as `https://clinic.example/plan/fever-workup`. */
  url: z.string().trim().max(300).regex(/^$|^[A-Za-z][A-Za-z0-9+.-]*:\S+$/, "validation.invalidFormat"),
  version: z.string().trim().max(50),
  publisher: z.string().trim().max(200),
  experimental: z.boolean(),
  description: z.string().trim().max(2000),
  usage: z.string().trim().max(2000),
  purpose: z.string().trim().max(2000),
  copyright: z.string().trim().max(1000),
  topic: z.array(CodeableConceptSchema).max(20),
  goal: z.array(PlanGoalSchema).max(20),
  action: z.array(PlanActionSchema).max(50),
  identifiers: z.array(IdentifierSchema).max(20),
});
export type TPlanDefinitionForm = z.infer<typeof PlanDefinitionFormSchema>;

export const PlanDefinitionUpdateSchema = PlanDefinitionFormSchema.extend({
  id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/),
});
export type TPlanDefinitionUpdate = z.infer<typeof PlanDefinitionUpdateSchema>;

export const emptyPlanGoal = (): PlanGoalForm => ({
  category: emptyCodeableConcept(),
  description: emptyCodeableConcept(),
  priority: emptyCodeableConcept(),
  extra: {},
});

export const emptyPlanAction = (): PlanActionForm => ({
  title: "",
  description: "",
  code: [],
  priority: "",
  groupingBehavior: "",
  selectionBehavior: "",
  requiredBehavior: "",
  precheckBehavior: "",
  cardinalityBehavior: "",
  definition: emptyReference(),
  extra: {},
});

/** A new PlanDefinition: active order-set by default, fresh arrays. */
export const emptyPlanDefinitionForm = (): TPlanDefinitionForm => ({
  title: "",
  name: "",
  subtitle: "",
  status: "active",
  type: "order-set",
  url: "",
  version: "",
  publisher: "",
  experimental: false,
  description: "",
  usage: "",
  purpose: "",
  copyright: "",
  topic: [],
  goal: [],
  action: [],
  identifiers: [],
});
