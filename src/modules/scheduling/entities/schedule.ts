import { z } from "zod";
import { CodeableConceptSchema, IdentifierSchema, PeriodSchema, ReferenceSchema, emptyPeriod } from "@/modules/shared/entities/fhir";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * A Schedule (the container of time that bookable Slots belong to: "Dr Rao's clinic", "MRI room 2") as the
 * application sees it: the form model plus the server's id and last-change time.
 */
export type Schedule = TScheduleForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** `true` and `false`: FHIR `active` is a boolean, so the table's filter has two values. */
export const ACTIVE_FILTER_VALUES = ["true", "false"] as const;

export const schedulesQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["lastUpdated"],
  // `actor` is a link ("Practitioner/1", "Location/2", ...): lists the schedules of one person, place or device.
  filterableColumns: ["active", "actor"],
  defaultSort: [{ id: "lastUpdated", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

const concepts = z.array(CodeableConceptSchema).max(20);

/** The create and edit form, shared by the browser form and the server action. It covers the whole FHIR R4 Schedule. */
export const ScheduleFormSchema = z.object({
  active: z.boolean(),
  /** Who or what the schedule is for (at least one): a practitioner, a location, a device, a healthcare service. */
  actors: z.array(ReferenceSchema).min(1, "validation.required").max(20),
  serviceCategories: concepts,
  serviceTypes: concepts,
  specialties: concepts,
  /** The time span within which slots are offered. */
  planningHorizon: PeriodSchema,
  comment: z.string().trim().max(500),
  identifiers: z.array(IdentifierSchema).max(20),
});
export type TScheduleForm = z.infer<typeof ScheduleFormSchema>;

export const ScheduleUpdateSchema = ScheduleFormSchema.extend({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });
export type TScheduleUpdate = z.infer<typeof ScheduleUpdateSchema>;

/** A new schedule: active, with one empty actor row. A function so each form gets fresh arrays. */
export const emptyScheduleForm = (): TScheduleForm => ({
  active: true,
  actors: [{ reference: "", display: "" }],
  serviceCategories: [],
  serviceTypes: [],
  specialties: [],
  planningHorizon: emptyPeriod(),
  comment: "",
  identifiers: [],
});

/** What the table shows per row (plain strings, ready to render). */
export interface ScheduleRow {
  id: string;
  /** Who or what the schedule is for (names, joined). */
  actors: string;
  serviceType: string;
  specialty: string;
  horizonEnd: string;
  active: boolean;
  lastUpdated: string;
}
