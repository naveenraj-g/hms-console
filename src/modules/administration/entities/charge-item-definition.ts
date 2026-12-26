import { z } from "zod";
import {
  CodeableConceptSchema,
  FHIR_ID,
  IdentifierSchema,
  PeriodSchema,
  ReferenceSchema,
  emptyCodeableConcept,
  emptyPeriod,
} from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * A ChargeItemDefinition (FHIR R5 pricing / tariff definition for a test, scan, medication, or service)
 * as the application sees it. FHIR knowledge lives in the mapper, not here.
 */
export type ChargeItemDefinition = TChargeItemDefinitionForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** One row in the ChargeItemDefinitions table: plain strings and formatted price the UI renders directly. */
export interface ChargeItemDefinitionRow {
  id: string;
  title: string;
  code: string;
  /** The base amount as plain digits ("150"), shown as money by the screen in the user's language; empty when there is none. */
  basePrice: string;
  currency: string;
  instanceCount: number;
  status: ChargeItemDefinitionStatus;
  lastUpdated: string;
}

/** FHIR R5 `PublicationStatus` codes for `ChargeItemDefinition.status`. */
export const CHARGE_ITEM_DEFINITION_STATUSES = ["draft", "active", "retired", "unknown"] as const;
export type ChargeItemDefinitionStatus = (typeof CHARGE_ITEM_DEFINITION_STATUSES)[number];

/** FHIR R5 `InvoicePriceComponentType` codes for `propertyGroup.priceComponent.type`. */
export const PRICE_COMPONENT_TYPES = [
  "base",
  "surcharge",
  "deduction",
  "discount",
  "tax",
  "informational",
] as const;
export type PriceComponentType = (typeof PRICE_COMPONENT_TYPES)[number];

/** The URL query of the charge item definitions table. */
export const chargeItemDefinitionsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["title", "name", "lastUpdated"],
  filterableColumns: ["status"],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

const decimalText = z
  .string()
  .trim()
  .regex(/^(-?\d+(\.\d+)?)?$/);

export const PriceComponentSchema = z.object({
  type: z.enum(PRICE_COMPONENT_TYPES),
  code: CodeableConceptSchema,
  factor: decimalText,
  amountValue: decimalText,
  amountCurrency: z.string().trim().max(10),
});
export type PriceComponentForm = z.infer<typeof PriceComponentSchema>;

export const PropertyGroupSchema = z.object({
  priceComponent: z.array(PriceComponentSchema).max(20),
});
export type PropertyGroupForm = z.infer<typeof PropertyGroupSchema>;

export const ApplicabilitySchema = z.object({
  description: z.string().trim().max(500),
  expression: z.string().trim().max(500),
  language: z.string().trim().max(100),
  effectivePeriod: PeriodSchema,
});
export type ApplicabilityForm = z.infer<typeof ApplicabilitySchema>;

/**
 * The create and edit form, shared by the browser form and the server action. Covers FHIR R5 `ChargeItemDefinition`.
 */
const ChargeItemDefinitionFields = z.object({
  title: z.string().trim().min(1).max(200),
  name: z.string().trim().max(120),
  status: z.enum(CHARGE_ITEM_DEFINITION_STATUSES),
  url: z.string().trim().max(300),
  version: z.string().trim().max(50),
  publisher: z.string().trim().max(200),
  experimental: z.boolean(),
  code: CodeableConceptSchema,
  description: z.string().trim().max(2000),
  purpose: z.string().trim().max(2000),
  copyright: z.string().trim().max(1000),
  instance: z.array(ReferenceSchema).max(30),
  applicability: z.array(ApplicabilitySchema).max(20),
  propertyGroup: z.array(PropertyGroupSchema).max(20),
  identifiers: z.array(IdentifierSchema).max(20),
});

/**
 * An ACTIVE price must say what it costs: the billing desk reads the first `base` amount, and a price without
 * one shows as "No price set". The error lands on that amount's box (the first base row, or the first row).
 */
function requireBaseAmount(form: z.infer<typeof ChargeItemDefinitionFields>, ctx: z.RefinementCtx) {
  if (form.status !== "active") return;
  const rows = form.propertyGroup.flatMap((group, g) => group.priceComponent.map((component, c) => ({ g, c, component })));
  if (rows.some(({ component }) => component.type === "base" && component.amountValue)) return;
  const target = rows.find(({ component }) => component.type === "base") ?? rows[0];
  ctx.addIssue({
    code: "custom",
    message: "validation.baseAmountRequired",
    path: target ? ["propertyGroup", target.g, "priceComponent", target.c, "amountValue"] : ["propertyGroup"],
  });
}

export const ChargeItemDefinitionFormSchema = ChargeItemDefinitionFields.superRefine(requireBaseAmount);
export type TChargeItemDefinitionForm = z.infer<typeof ChargeItemDefinitionFields>;

export const ChargeItemDefinitionUpdateSchema = ChargeItemDefinitionFields.extend({
  id: z.string().regex(FHIR_ID),
}).superRefine(requireBaseAmount);
export type TChargeItemDefinitionUpdate = z.infer<typeof ChargeItemDefinitionUpdateSchema>;

export const emptyPriceComponent = (): PriceComponentForm => ({
  type: "base",
  code: emptyCodeableConcept(),
  factor: "",
  amountValue: "",
  amountCurrency: "INR",
});

export const emptyPropertyGroup = (): PropertyGroupForm => ({
  priceComponent: [emptyPriceComponent()],
});

export const emptyApplicability = (): ApplicabilityForm => ({
  description: "",
  expression: "",
  language: "",
  effectivePeriod: emptyPeriod(),
});

/** A new ChargeItemDefinition: active status, one base INR price group, fresh arrays. */
export const emptyChargeItemDefinitionForm = (): TChargeItemDefinitionForm => ({
  title: "",
  name: "",
  status: "active",
  url: "",
  version: "",
  publisher: "",
  experimental: false,
  code: emptyCodeableConcept(),
  description: "",
  purpose: "",
  copyright: "",
  instance: [],
  applicability: [],
  propertyGroup: [emptyPropertyGroup()],
  identifiers: [],
});
