/**
 * Facts about the clinic shown on its home page. Texts that need translating are in `messages/<locale>/clinic.json`
 * under the keys listed here. Check these with the clinic before relying on them: they came from public listings.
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

/** Regular opening hours in Indian time, minutes after midnight. Days are 0 = Sunday ... 6 = Saturday; null is closed. */
export const OPENING_HOURS = { timeZone: "Asia/Kolkata", open: 9 * 60, close: 20 * 60, openDays: [1, 2, 3, 4, 5, 6] } as const;

export const WEEK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const TREATMENTS = ["gastritis", "nausea", "pancreaticStones", "rectalBleeding", "oesophagealStent", "palliative"] as const;
export const PROCEDURES = ["endoscopy", "fibroscan"] as const;
export const BLOOD_TESTS = ["liverFunction", "bilirubin", "amylase", "alkalinePhosphatase", "alphaFetoprotein", "bleedingTime"] as const;
export const FACILITIES = ["pharmacy", "testing", "entrance", "restroom", "parking", "payments"] as const;
