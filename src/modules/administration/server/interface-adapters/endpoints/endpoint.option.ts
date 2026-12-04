import { endpointLabel } from "./endpoint.presenter";
import type { Endpoint } from "../../../entities/endpoint";

/** An Endpoint as offered in a picker. */
export interface EndpointOption {
  /** FHIR reference, "Endpoint/123". */
  reference: string;
  name: string;
}

export const toEndpointOption = (endpoint: Endpoint): EndpointOption => ({ reference: `Endpoint/${endpoint.id}`, name: endpointLabel(endpoint) });
