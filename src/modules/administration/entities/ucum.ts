/**
 * UCUM (http://unitsofmeasure.org) is how a lab value's unit is written so a program can compare it. The definitions
 * the clinic loaded carry `system` and `code` beside the unit text. The form only asks for the unit text, so when it is
 * one of these well-known UCUM units the system and code are filled in (and kept in step when the unit is changed).
 * Any other text is saved as typed, with no system or code: a made-up UCUM code would be refused by the FHIR server.
 */
export const UCUM_SYSTEM = "http://unitsofmeasure.org";

const UNITS = [
  // the units of the clinic's own definitions
  "%", "/[HPF]", "10*3/uL", "10*6/uL", "U/L", "U/mL", "[pH]", "a", "dB/m", "fL", "g/dL", "kPa", "mg/dL", "min", "mm/h",
  "mmol/L", "ng/mL", "pg", "s", "{INR}", "{sg}",
  // common ones a new definition is likely to need
  "g/L", "mg/L", "ug/dL", "ug/L", "pg/mL", "umol/L", "mEq/L", "IU/L", "mIU/L", "uIU/mL", "10*9/L", "10*12/L", "mL", "L",
  "mo", "wk", "d", "h", "mm[Hg]", "Cel", "kg", "g", "cm", "m",
] as const;

export const COMMON_UCUM_UNITS: ReadonlySet<string> = new Set(UNITS);
