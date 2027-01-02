/**
 * Facts about the clinic that more than one feature prints or shows: its home page (marketing) and the invoice (billing).
 * Check these with the clinic before relying on them: they came from public listings.
 */
export const CLINIC = {
  name: "Kumaran Gastro and Liver Care Center",
  shortName: "Kumaran",
  phoneDisplay: "+91 424 355 0477",
  phoneHref: "tel:+914243550477",
  addressLines: ["5/4, Dr. Radha Krishnan Rd, Teachers Colony", "Palayapalayam, Erode, Tamil Nadu 638011"],
  directionsHref:
    "https://www.google.com/maps/search/?api=1&query=Kumaran+Gastro+and+Liver+Care+Center+5%2F4+Dr+Radha+Krishnan+Rd+Teachers+Colony+Erode+638011",
} as const;

/** The heading of the clinic's own printed paper (as on its prescription pad). Check with the clinic. */
export const LETTERHEAD = {
  name: "Kumaran Gastro & Liver Care Centre",
  lines: ["28, Veeramma Munivar Street, Teacher's Colony, Erode-11.", "Ph: 0424 - 3550477   Cell: 93617 53220"],
} as const;
