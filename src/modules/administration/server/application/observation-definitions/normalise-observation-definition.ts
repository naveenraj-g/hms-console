import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import type { QuantityRangeForm, SimpleQuantityForm } from "../../../entities/observation-definition";
import { COMMON_UCUM_UNITS, UCUM_SYSTEM } from "../../../entities/ucum";
import type { ObservationDefinitionCommand } from "../../domain/observation-definitions.service";

const hasQuantity = (q: SimpleQuantityForm): boolean => Boolean(q.value || q.unit || q.system || q.code);
const hasRange = (r: QuantityRangeForm): boolean => hasQuantity(r.low) || hasQuantity(r.high);
const hasConcept = (c: CodeableConcept): boolean =>
  Boolean(c.text || c.coding.some((item) => Boolean(item.code || item.display || item.system)));

/**
 * Keeps a unit and its UCUM system and code in step. A well-known UCUM unit gets the system and a code equal to the
 * unit (a new row typed in the form has neither; an edited unit would otherwise keep the old code). Any other text is
 * left exactly as typed: a made-up UCUM code would be refused by the FHIR server.
 */
export function withUcum(q: SimpleQuantityForm): SimpleQuantityForm {
  const unit = q.unit.trim();
  if (!COMMON_UCUM_UNITS.has(unit)) return q;
  const managed = !q.system || q.system === UCUM_SYSTEM;
  return managed ? { ...q, unit, system: UCUM_SYSTEM, code: unit } : q;
}

const rangeWithUcum = (r: QuantityRangeForm): QuantityRangeForm => ({ low: withUcum(r.low), high: withUcum(r.high) });

/** Trims text, fills in UCUM codes and drops completely empty qualifiedInterval rows before sending to the gateway. */
export function normaliseObservationDefinition(command: ObservationDefinitionCommand): ObservationDefinitionCommand {
  return {
    ...command,
    preferredReportName: command.preferredReportName.trim(),
    qualifiedInterval: command.qualifiedInterval
      .map((row) => ({
        ...row,
        condition: row.condition.trim(),
        range: rangeWithUcum(row.range),
        age: rangeWithUcum(row.age),
        gestationalAge: rangeWithUcum(row.gestationalAge),
      }))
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
