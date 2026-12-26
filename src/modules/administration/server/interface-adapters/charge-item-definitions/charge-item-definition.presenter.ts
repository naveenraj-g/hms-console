import type { CodeableConcept } from "@/modules/shared/entities/fhir";
import type { ChargeItemDefinition, ChargeItemDefinitionRow } from "../../../entities/charge-item-definition";

const codeLabel = (concept?: CodeableConcept) =>
  concept?.coding[0]?.code || concept?.text || concept?.coding[0]?.display || "";

const basePriceLabel = (item: ChargeItemDefinition): string => {
  const components = item.propertyGroup.flatMap((g) => g.priceComponent);
  const base = components.find((c) => c.type === "base" && c.amountValue) ?? components.find((c) => c.amountValue);
  if (!base?.amountValue) return "";
  return `${base.amountCurrency || "INR"} ${base.amountValue}`;
};

/** A ChargeItemDefinition as a table row: plain strings and counts the UI renders directly. */
export function toChargeItemDefinitionRow(item: ChargeItemDefinition): ChargeItemDefinitionRow {
  return {
    id: item.id,
    title: item.title || item.name || codeLabel(item.code) || item.id,
    code: codeLabel(item.code),
    basePrice: basePriceLabel(item),
    instanceCount: item.instance.length,
    status: item.status,
    lastUpdated: item.lastUpdated ?? "",
  };
}
