import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import type { PlanDefinitionCommand } from "../../domain/plan-definitions.service";

const hasConcept = (c: CodeableConcept): boolean =>
  Boolean(c.text || c.coding.some((item) => Boolean(item.code || item.display || item.system)));

/** Trims text and drops empty goals and actions before sending to the gateway. */
export function normalisePlanDefinition(command: PlanDefinitionCommand): PlanDefinitionCommand {
  return {
    ...command,
    title: command.title.trim(),
    name: command.name.trim(),
    subtitle: command.subtitle.trim(),
    url: command.url.trim(),
    version: command.version.trim(),
    publisher: command.publisher.trim(),
    description: command.description.trim(),
    usage: command.usage.trim(),
    purpose: command.purpose.trim(),
    copyright: command.copyright.trim(),
    goal: command.goal.filter(
      (g) => Boolean(hasConcept(g.description) || hasConcept(g.category) || hasConcept(g.priority) || Object.keys(g.extra).length > 0),
    ),
    action: command.action
      .map((a) => ({
        ...a,
        title: a.title.trim(),
        description: a.description.trim(),
        definition: { reference: a.definition.reference.trim(), display: a.definition.display.trim() },
      }))
      .filter((a) =>
        Boolean(
          a.title ||
            a.description ||
            a.code.some(hasConcept) ||
            a.definition.reference ||
            a.priority ||
            a.groupingBehavior ||
            a.selectionBehavior ||
            a.requiredBehavior ||
            a.precheckBehavior ||
            a.cardinalityBehavior ||
            Object.keys(a.extra).length > 0,
        ),
      ),
  };
}
