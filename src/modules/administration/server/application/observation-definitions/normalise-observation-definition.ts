import type {
  ObservationDefinitionCommand,
} from "../../domain/observation-definitions.service";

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
            row.range.low.value ||
              row.range.high.value ||
              row.age.low.value ||
              row.age.high.value ||
              row.gestationalAge.low.value ||
              row.gestationalAge.high.value ||
              row.context.text ||
              row.context.coding.length > 0 ||
              row.appliesTo.length > 0 ||
              row.gender ||
              row.condition,
          ),
      ),
  };
}
