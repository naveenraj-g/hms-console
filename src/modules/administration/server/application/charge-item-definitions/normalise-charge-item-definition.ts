import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import type { ChargeItemDefinitionCommand } from "../../domain/charge-item-definitions.service";

const hasConcept = (c: CodeableConcept): boolean =>
  Boolean(c.text || c.coding.some((item) => Boolean(item.code || item.display || item.system)));

/** Trims text and drops empty references, applicability, and price components before sending. */
export function normaliseChargeItemDefinition(command: ChargeItemDefinitionCommand): ChargeItemDefinitionCommand {
  return {
    ...command,
    title: command.title.trim(),
    name: command.name.trim(),
    url: command.url.trim(),
    version: command.version.trim(),
    publisher: command.publisher.trim(),
    description: command.description.trim(),
    purpose: command.purpose.trim(),
    copyright: command.copyright.trim(),
    instance: command.instance.filter((r) => Boolean(r.reference.trim())),
    applicability: command.applicability
      .map((a) => ({
        ...a,
        description: a.description.trim(),
        expression: a.expression.trim(),
        language: a.language.trim(),
      }))
      .filter((a) => Boolean(a.description || a.expression || a.language || a.effectivePeriod.start || a.effectivePeriod.end)),
    propertyGroup: command.propertyGroup
      .map((group) => ({
        priceComponent: group.priceComponent
          .map((pc) => ({
            ...pc,
            amountCurrency: pc.amountCurrency.trim() || "INR",
          }))
          .filter((pc) => Boolean(pc.amountValue || pc.factor || hasConcept(pc.code))),
      }))
      .filter((group) => group.priceComponent.length > 0),
  };
}
