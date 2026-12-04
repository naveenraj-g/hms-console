import { ValidationError } from "@/modules/shared/server/errors";
import type { LocationCommand } from "../../domain/locations.service";

/**
 * Business rules for what the user entered, applied on create and update: a name is required, other names are
 * trimmed without duplicates (none repeats the name), and a day appears once per opening-hours row.
 * Empty rows are dropped later, when the FHIR elements are built.
 */
export function normaliseLocation(command: LocationCommand): LocationCommand {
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

  const hours = command.hours.map((row) => ({ ...row, daysOfWeek: [...new Set(row.daysOfWeek)] }));
  return { ...command, name, aliases, hours };
}
