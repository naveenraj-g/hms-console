import type { Discipline } from "@/modules/shared/entities/diagnostics/order";

export const laboratoryPaths = {
  list: (discipline: Discipline) => `/laboratory/${discipline}`,
  order: (discipline: Discipline, orderId: string) => `/laboratory/${discipline}/orders/${encodeURIComponent(orderId)}`,
  patient: (discipline: Discipline, patientId: string) => `/laboratory/${discipline}/${encodeURIComponent(patientId)}`,
};
