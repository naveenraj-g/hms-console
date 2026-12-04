import type { Practitioner } from "../../../entities/practitioner";
import { practitionerLabel } from "./practitioner.presenter";

/** A Practitioner as offered in a picker. */
export interface PractitionerOption {
  /** FHIR reference, "Practitioner/123". */
  reference: string;
  name: string;
}

export const toPractitionerOption = (practitioner: Practitioner): PractitionerOption => ({
  reference: `Practitioner/${practitioner.id}`,
  name: practitionerLabel(practitioner),
});
