import type { PractitionerRole } from "../../../entities/practitioner-role";
import { practitionerRoleLabel } from "./practitioner-role.presenter";

/** A PractitionerRole as offered in a picker. */
export interface PractitionerRoleOption {
  /** FHIR reference, "PractitionerRole/123". */
  reference: string;
  name: string;
}

export const toPractitionerRoleOption = (role: PractitionerRole): PractitionerRoleOption => ({
  reference: `PractitionerRole/${role.id}`,
  name: practitionerRoleLabel(role),
});
