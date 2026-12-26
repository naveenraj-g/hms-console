import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import type { ChargeItemDefinition, ChargeItemDefinitionRow } from "../../../entities/charge-item-definition";

const codeLabel = (concept?: CodeableConcept) =>
  concept?.coding[0]?.code || concept?.text || concept?.coding[0]?.display || "";

const basePrice = (item: ChargeItemDefinition) => {
  const components = item.propertyGroup.flatMap((g) => g.priceComponent);
  return components.find((c) => c.type === "base" && c.amountValue) ?? components.find((c) => c.amountValue);
};

/** A ChargeItemDefinition as a table row: plain strings and counts the UI renders directly. */
export function toChargeItemDefinitionRow(item: ChargeItemDefinition): ChargeItemDefinitionRow {
  return {
    id: item.id,
    title: item.title || item.name || codeLabel(item.code) || item.id,
    code: codeLabel(item.code),
    basePrice: basePrice(item)?.amountValue ?? "",
    currency: basePrice(item)?.amountCurrency || "INR",
    instanceCount: item.instance.length,
    status: item.status,
    lastUpdated: item.lastUpdated ?? "",
  };
}
