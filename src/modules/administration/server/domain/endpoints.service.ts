import type { Actor } from "@/modules/shared/entities/auth/actor";

/** An Endpoint (an address a system can be reached at) as offered in a picker. */
export interface EndpointOption {
  /** FHIR reference, "Endpoint/123". */
  reference: string;
  name: string;
}

/** What the application needs from Endpoint data: only a name search, to link endpoints to organizations. */
export interface EndpointsService {
  search(actor: Actor, text: string, limit: number): Promise<EndpointOption[]>;
}
