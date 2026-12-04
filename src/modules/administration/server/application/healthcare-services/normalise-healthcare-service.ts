import { ValidationError } from "@/modules/shared/server/errors";
import type { HealthcareServiceCommand } from "../../domain/healthcare-services.service";

/**
 * Business rules for what the user entered, applied on create and update: a name is required, a day
 * appears once per availability row, and a "not available" period needs its reason (FHIR requires it).
 * Empty rows are dropped later, when the FHIR elements are built.
 */
export function normaliseHealthcareService(command: HealthcareServiceCommand): HealthcareServiceCommand {
  const name = command.name.trim();
  if (!name) throw new ValidationError("Name is required", { name: ["validation.required"] });

  command.notAvailable.forEach((row, index) => {
    const filled = row.description.trim() || row.during.start.trim() || row.during.end.trim();
    if (filled && !row.description.trim()) {
      throw new ValidationError("A reason is required", { [`notAvailable.${index}.description`]: ["validation.required"] });
    }
  });

  const availableTimes = command.availableTimes.map((row) => ({ ...row, daysOfWeek: [...new Set(row.daysOfWeek)] }));
  return { ...command, name, availableTimes };
}
