import type { Coverage, CoverageRow } from "../../../entities/coverage";

/** A short name for messages: whose coverage, and what kind. */
export const coverageLabel = (coverage: Pick<Coverage, "beneficiary" | "type" | "id">) =>
  [coverage.beneficiary.display || coverage.beneficiary.reference, coverage.type.coding[0]?.display || coverage.type.text].filter(Boolean).join(", ") || coverage.id;

/** A Coverage as a table row: plain strings the UI can render directly. */
export function toCoverageRow(coverage: Coverage): CoverageRow {
  return {
    id: coverage.id,
    beneficiary: coverage.beneficiary.display || coverage.beneficiary.reference,
    type: coverage.type.coding[0]?.display || coverage.type.coding[0]?.code || coverage.type.text,
    payor: coverage.payors[0]?.display || coverage.payors[0]?.reference || "",
    subscriberId: coverage.subscriberId,
    periodEnd: coverage.period.end,
    status: coverage.status,
    lastUpdated: coverage.lastUpdated ?? "",
  };
}
