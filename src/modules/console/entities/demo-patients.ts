import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/** Sample data model for the data-table reference page. Not real patient data. */
export const demoStatuses = ["scheduled", "inProgress", "completed", "cancelled"] as const;
export const demoDepartments = ["cardiology", "orthopedics", "pediatrics", "neurology", "general", "radiology"] as const;

export type DemoStatus = (typeof demoStatuses)[number];
export type DemoDepartment = (typeof demoDepartments)[number];

export interface DemoPatient {
  id: string;
  mrn: string;
  name: string;
  department: DemoDepartment;
  doctor: string;
  status: DemoStatus;
  /** ISO date (yyyy-mm-dd). */
  lastVisit: string;
}

/**
 * Shared by the server page (parse + validate the URL, query the data) and the client table
 * (write the URL). Only the listed columns can be sorted or filtered from the URL.
 */
export const demoPatientsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["mrn", "name", "department", "doctor", "status", "lastVisit"],
  filterableColumns: ["status", "department"],
  defaultSort: [{ id: "lastVisit", desc: true }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;
