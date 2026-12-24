import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/** A patient as the laboratory's list shows them. */
export interface LabPatient {
  id: string;
  name: string;
  /** The medical record number (else the first identifier). */
  identifier: string;
  gender: string;
  /** Age in years, or "" when the birth date is not known. */
  age: string;
}

export const labPatientsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["name", "lastUpdated"],
  filterableColumns: [],
  defaultSort: [{ id: "name", desc: false }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

export type LabPatientSort = (typeof labPatientsQueryConfig.sortableColumns)[number];

/** Ids that are safe to put into a FHIR search. */
export const isPatientId = (value: string): boolean => /^[A-Za-z0-9\-.]{1,64}$/.test(value);
