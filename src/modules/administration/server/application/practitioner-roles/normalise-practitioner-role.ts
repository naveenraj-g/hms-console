import { ValidationError } from "@/modules/shared/server/errors";
import type { TPractitionerRoleForm } from "../../../entities/practitioner-role";

/** Business rules applied on create and update: a role belongs to a practitioner, and a day appears once per availability row. */
export function normalisePractitionerRole(command: TPractitionerRoleForm): TPractitionerRoleForm {
  if (!command.practitioner.reference.startsWith("Practitioner/")) {
    throw new ValidationError("A practitioner is required", { "practitioner.reference": ["validation.required"] });
  }
  const availableTimes = command.availableTimes.map((row) => ({ ...row, daysOfWeek: [...new Set(row.daysOfWeek)] }));
  return { ...command, availableTimes };
}
