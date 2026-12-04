import { ValidationError } from "@/modules/shared/server/errors";
import type { TPatientForm } from "../../../entities/patient";

/**
 * Business rules applied on create and update: a name that says something, no date of death for a patient who
 * is not marked deceased, and a birth order only for a multiple birth.
 */
export function normalisePatient(command: TPatientForm): TPatientForm {
  const named = command.names.some((name) => name.text.trim() || name.family.trim() || name.given.trim());
  if (!named) throw new ValidationError("A name is required", { "names.0.family": ["validation.required"] });
  if (command.deceasedDateTime && !command.deceased) {
    throw new ValidationError("Mark the patient deceased to record a date of death", { deceasedDateTime: ["validation.invalidOption"] });
  }
  if (command.birthOrder && command.multipleBirth !== "yes") {
    throw new ValidationError("Birth order needs a multiple birth", { birthOrder: ["validation.invalidOption"] });
  }
  return command;
}
