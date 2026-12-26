import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/** A patient as the pharmacy desk's list shows them. */
export interface PharmacyPatient {
  id: string;
  name: string;
  /** The medical record number (else the first identifier). */
  identifier: string;
  gender: string;
  /** Age in years, or "" when the birth date is not known. */
  age: string;
}

export const pharmacyPatientsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["name", "lastUpdated"],
  filterableColumns: [],
  defaultSort: [{ id: "name", desc: false }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

export type PharmacyPatientSort = (typeof pharmacyPatientsQueryConfig.sortableColumns)[number];

/** Ids that are safe to put into a FHIR search. */
export const isFhirId = (value: string): boolean => /^[A-Za-z0-9\-.]{1,64}$/.test(value);
