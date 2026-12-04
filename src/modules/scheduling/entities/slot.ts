import { z } from "zod";
import { CodeableConceptSchema, IdentifierSchema, ReferenceSchema, emptyCodeableConcept, emptyReference } from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * A Slot (one bookable interval of a Schedule: "09:00 to 09:15, free") as the application sees it: the form
 * model plus the server's id and last-change time.
 */
export type Slot = TSlotForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** FHIR `slotstatus` (a required binding). */
export const SLOT_STATUSES = ["busy", "free", "busy-unavailable", "busy-tentative", "entered-in-error"] as const;

export const slotsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["start", "lastUpdated"],
  // `schedule` is a "Schedule/<id>" link: lists the slots of one schedule.
  filterableColumns: ["status", "schedule"],
  defaultSort: [{ id: "start", desc: false }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

/** A date and time as a `datetime-local` input holds it, or a full FHIR instant. */
const instant = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/, "validation.invalidFormat");

const concepts = z.array(CodeableConceptSchema).max(20);

/** The create and edit form, shared by the browser form and the server action. It covers the whole FHIR R4 Slot. */
export const SlotFormSchema = z
  .object({
    status: z.enum(SLOT_STATUSES),
    /** The schedule the slot belongs to (required). */
    schedule: ReferenceSchema.refine((reference) => reference.reference.length > 0, { path: ["reference"], message: "validation.required" }),
    start: instant,
    end: instant,
    appointmentType: CodeableConceptSchema,
    serviceCategories: concepts,
    serviceTypes: concepts,
    specialties: concepts,
    /** Booked beyond its capacity (a double booking). */
    overbooked: z.boolean(),
    comment: z.string().trim().max(500),
    identifiers: z.array(IdentifierSchema).max(20),
  })
  .refine((slot) => Date.parse(slot.end) > Date.parse(slot.start) || Number.isNaN(Date.parse(slot.start)) || Number.isNaN(Date.parse(slot.end)), {
    path: ["end"],
    message: "validation.periodOrder",
  });
export type TSlotForm = z.infer<typeof SlotFormSchema>;

export const SlotUpdateSchema = SlotFormSchema.and(z.object({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) }));
export type TSlotUpdate = z.infer<typeof SlotUpdateSchema>;

/** A new slot: free, nothing else filled in. A function so each form gets fresh arrays. */
export const emptySlotForm = (): TSlotForm => ({
  status: "free",
  schedule: emptyReference(),
  start: "",
  end: "",
  appointmentType: emptyCodeableConcept(),
  serviceCategories: [],
  serviceTypes: [],
  specialties: [],
  overbooked: false,
  comment: "",
  identifiers: [],
});

/** What the table shows per row (plain strings, ready to render). */
export interface SlotRow {
  id: string;
  schedule: string;
  start: string;
  end: string;
  appointmentType: string;
  status: string;
  lastUpdated: string;
}
