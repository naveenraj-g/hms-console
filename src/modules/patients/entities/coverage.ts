import { z } from "zod";
import {
  CodeableConceptSchema,
  IdentifierSchema,
  PeriodSchema,
  ReferenceSchema,
  emptyCodeableConcept,
  emptyPeriod,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * A Coverage (an insurance policy or other way a patient's care is paid for) as the application sees it:
 * the form model plus the server's id and last-change time.
 */
export type Coverage = TCoverageForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** FHIR `fm-status` (a required binding). */
export const COVERAGE_STATUSES = ["active", "cancelled", "draft", "entered-in-error"] as const;
/** What a cost amount is measured in. */
export const COST_KINDS = ["money", "quantity"] as const;

export const coveragesQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["lastUpdated"],
  // `patient` is a "Patient/<id>" link: lists the coverage of one patient.
  filterableColumns: ["status", "patient"],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

const text = (max: number) => z.string().trim().max(max);

/** Part of the plan the member belongs to: a group, a plan, a sub-plan. */
const ClassSchema = z.object({ type: CodeableConceptSchema, value: text(100), name: text(200) });
export type CoverageClass = z.infer<typeof ClassSchema>;

/** When a cost does not apply: a coded reason for a period. */
const ExceptionSchema = z.object({ type: CodeableConceptSchema, period: PeriodSchema });

/** What the patient pays for a kind of service: an amount of money or a quantity (for example a percentage). */
const CostSchema = z.object({
  type: CodeableConceptSchema,
  kind: z.enum(["", ...COST_KINDS]),
  /** A decimal number as text (empty when there is no amount). */
  value: z.string().trim().regex(/^(-?\d{1,12}(\.\d{1,4})?)?$/),
  /** Currency code ("INR") for money, unit ("%") for a quantity. */
  unit: text(20),
  exceptions: z.array(ExceptionSchema).max(10),
});
export type CoverageCost = z.infer<typeof CostSchema>;

/** The create and edit form, shared by the browser form and the server action. It covers the whole FHIR R4 Coverage. */
export const CoverageFormSchema = z.object({
  status: z.enum(COVERAGE_STATUSES),
  type: CodeableConceptSchema,
  /** The patient the coverage is for (required). */
  beneficiary: ReferenceSchema.refine((reference) => reference.reference.length > 0, { path: ["reference"], message: "validation.required" }),
  policyHolder: ReferenceSchema,
  subscriber: ReferenceSchema,
  subscriberId: text(100),
  /** The beneficiary's member number within the plan. */
  dependent: text(100),
  /** How the beneficiary relates to the subscriber (self, spouse, child...). */
  relationship: CodeableConceptSchema,
  period: PeriodSchema,
  /** Who pays (at least one): the insurer or another payer. */
  payors: z.array(ReferenceSchema).min(1, "validation.required").max(10),
  classes: z.array(ClassSchema).max(20),
  /** 1 = primary, 2 = secondary...; empty = not ordered. */
  order: z.string().trim().regex(/^\d{0,2}$/),
  network: text(200),
  costs: z.array(CostSchema).max(20),
  subrogation: z.boolean(),
  contracts: z.array(ReferenceSchema).max(10),
  identifiers: z.array(IdentifierSchema).max(20),
});
export type TCoverageForm = z.infer<typeof CoverageFormSchema>;

export const CoverageUpdateSchema = CoverageFormSchema.extend({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });
export type TCoverageUpdate = z.infer<typeof CoverageUpdateSchema>;

export const emptyCoverageClass = (): CoverageClass => ({ type: emptyCodeableConcept(), value: "", name: "" });
export const emptyCoverageCost = (): CoverageCost => ({ type: emptyCodeableConcept(), kind: "", value: "", unit: "", exceptions: [] });
export const emptyCostException = () => ({ type: emptyCodeableConcept(), period: emptyPeriod() });

/** A new coverage: active, nothing else filled in. A function so each form gets fresh arrays. */
export const emptyCoverageForm = (): TCoverageForm => ({
  status: "active",
  type: emptyCodeableConcept(),
  beneficiary: emptyReference(),
  policyHolder: emptyReference(),
  subscriber: emptyReference(),
  subscriberId: "",
  dependent: "",
  relationship: emptyCodeableConcept(),
  period: emptyPeriod(),
  payors: [emptyReference()],
  classes: [],
  order: "",
  network: "",
  costs: [],
  subrogation: false,
  contracts: [],
  identifiers: [],
});

/** What the table shows per row (plain strings, ready to render). */
export interface CoverageRow {
  id: string;
  beneficiary: string;
  type: string;
  payor: string;
  subscriberId: string;
  periodEnd: string;
  status: string;
  lastUpdated: string;
}
