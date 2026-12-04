import { ValidationError } from "@/modules/shared/server/errors";
import type { TPractitionerForm } from "../../../entities/practitioner";

/** Business rules applied on create and update: at least one name that says something (a family name, given names or the full text). */
export function normalisePractitioner(command: TPractitionerForm): TPractitionerForm {
  const named = command.names.some((name) => name.text.trim() || name.family.trim() || name.given.trim());
  if (!named) throw new ValidationError("A name is required", { "names.0.family": ["validation.required"] });
  return command;
}
