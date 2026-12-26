import type { PlanDefinition, PlanDefinitionRow } from "../../../entities/plan-definition";

/** A PlanDefinition as a table row: plain strings and counts the UI renders directly. */
export function toPlanDefinitionRow(item: PlanDefinition): PlanDefinitionRow {
  return {
    id: item.id,
    title: item.title || item.name || item.id,
    type: item.type,
    actionCount: item.action.length,
    goalCount: item.goal.length,
    status: item.status,
    lastUpdated: item.lastUpdated ?? "",
  };
}
