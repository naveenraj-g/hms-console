import type { Endpoint, EndpointRow } from "../../../entities/endpoint";

/** A short name for messages: the endpoint's name, or its address when it has none. */
export const endpointLabel = (endpoint: Pick<Endpoint, "name" | "address" | "id">) => endpoint.name || endpoint.address || endpoint.id;

/** An Endpoint as a table row: plain strings the UI can render directly. */
export function toEndpointRow(endpoint: Endpoint): EndpointRow {
  const type = endpoint.connectionType;
  return {
    id: endpoint.id,
    name: endpoint.name,
    address: endpoint.address,
    connectionType: type.display || type.code,
    managingOrganization: endpoint.managingOrganization.display || endpoint.managingOrganization.reference,
    status: endpoint.status,
    lastUpdated: endpoint.lastUpdated ?? "",
  };
}
