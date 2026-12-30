import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/** A patient as the coordinator's list shows them. */
export interface InpatientPatient {
  id: string;
  name: string;
  /** The medical record number (else the first identifier). */
  identifier: string;
  gender: string;
  /** Age in years, or "" when the birth date is not known. */
  age: string;
}

export const inpatientPatientsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["name", "lastUpdated"],
  filterableColumns: [],
  defaultSort: [{ id: "name", desc: false }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

export type InpatientPatientSort = (typeof inpatientPatientsQueryConfig.sortableColumns)[number];
