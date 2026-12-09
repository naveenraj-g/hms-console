export const practitionerPaths = {
  appointments: "/practitioner/appointments",
  appointment: (id: string) => `/practitioner/appointments/${encodeURIComponent(id)}`,
  inpatients: "/practitioner/inpatients",
  inpatient: (id: string) => `/practitioner/inpatients/${encodeURIComponent(id)}`,
};
