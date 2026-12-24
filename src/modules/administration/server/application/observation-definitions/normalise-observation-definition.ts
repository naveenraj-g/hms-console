import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import type { QuantityRangeForm, SimpleQuantityForm } from "../../../entities/observation-definition";
import type { ObservationDefinitionCommand } from "../../domain/observation-definitions.service";

const hasQuantity = (q: SimpleQuantityForm): boolean => Boolean(q.value || q.unit || q.system || q.code);
const hasRange = (r: QuantityRangeForm): boolean => hasQuantity(r.low) || hasQuantity(r.high);
const hasConcept = (c: CodeableConcept): boolean =>
  Boolean(c.text || c.coding.some((item) => Boolean(item.code || item.display || item.system)));

/** Trims text and drops completely empty qualifiedInterval rows before sending to the gateway. */
export function normaliseObservationDefinition(command: ObservationDefinitionCommand): ObservationDefinitionCommand {
  return {
    ...command,
    preferredReportName: command.preferredReportName.trim(),
    qualifiedInterval: command.qualifiedInterval
      .map((row) => ({ ...row, condition: row.condition.trim() }))
      .filter(
        (row) =>
          Boolean(
            hasRange(row.range) ||
              hasRange(row.age) ||
              hasRange(row.gestationalAge) ||
              hasConcept(row.context) ||
              row.appliesTo.some(hasConcept) ||
              row.gender ||
              row.condition,
          ),
      ),
  };
}
