import { ValidationError } from "@/modules/shared/server/errors";
import type { TCoverageForm } from "../../../entities/coverage";

/**
 * Business rules applied on create and update: the coverage is for a patient (a link to one), a payer is
 * named, and a cost with an amount says what it is measured in.
 */
export function normaliseCoverage(command: TCoverageForm): TCoverageForm {
  if (!command.beneficiary.reference.startsWith("Patient/")) {
    throw new ValidationError("A patient is required", { "beneficiary.reference": ["validation.required"] });
  }
  if (!command.payors.some((payor) => payor.reference.trim())) {
    throw new ValidationError("A payer is required", { "payors.0.reference": ["validation.required"] });
  }
  command.costs.forEach((cost, index) => {
    if (cost.value && !cost.kind) throw new ValidationError("Choose money or quantity", { [`costs.${index}.kind`]: ["validation.required"] });
    if (cost.kind === "money" && cost.value && !cost.unit) throw new ValidationError("A currency is required", { [`costs.${index}.unit`]: ["validation.required"] });
  });
  return command;
}
