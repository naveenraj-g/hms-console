export const admissionPaths = {
  board: "/front-office/admissions",
  /** The admission screen, optionally with a bed already chosen. */
  admit: (bedId?: string) => `/front-office/admissions/new${bedId ? `?bed=${encodeURIComponent(bedId)}` : ""}`,
};
