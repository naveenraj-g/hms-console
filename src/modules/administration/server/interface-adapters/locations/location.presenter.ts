import type { Location, LocationRow } from "../../../entities/location";

/** A Location as a table row: plain strings the UI can render directly. */
export function toLocationRow(location: Location): LocationRow {
  const concept = location.physicalType;
  return {
    id: location.id,
    name: location.name,
    physicalType: concept.coding[0]?.display || concept.coding[0]?.code || concept.text,
    city: location.address.city,
    phone: location.telecoms.find((point) => point.system === "phone")?.value ?? "",
    status: location.status,
    lastUpdated: location.lastUpdated ?? "",
  };
}
