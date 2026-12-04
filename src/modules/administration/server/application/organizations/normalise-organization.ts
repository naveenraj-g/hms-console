import { ValidationError } from "@/modules/shared/server/errors";
import type { OrganizationCommand } from "../../domain/organizations.service";

/**
 * Business rules for what the user entered, applied on create and update before anything is sent to the
 * FHIR server: a name is required; other names are trimmed, without duplicates, and none repeats the name.
 * Empty rows (an identifier with nothing in it, a blank address) are not rejected here: they are dropped when the
 * FHIR elements are built, because a FHIR server refuses empty values.
 */
export function normaliseOrganization(command: OrganizationCommand): OrganizationCommand {
  const name = command.name.trim();
  if (!name) throw new ValidationError("Name is required", { name: ["validation.required"] });

  const seen = new Set([name.toLowerCase()]);
  const aliases = command.aliases
    .map((alias) => ({ value: alias.value.trim() }))
    .filter((alias) => {
      const key = alias.value.toLowerCase();
      if (!alias.value || seen.has(key)) return false;
      seen.add(key);
      return true;
    });

  return { ...command, name, aliases };
}
