import type { Discipline } from "@/modules/shared/entities/diagnostics/order";

export const laboratoryPaths = {
  list: (discipline: Discipline) => `/laboratory/${discipline}`,
  patient: (discipline: Discipline, patientId: string) => `/laboratory/${discipline}/${encodeURIComponent(patientId)}`,
};
