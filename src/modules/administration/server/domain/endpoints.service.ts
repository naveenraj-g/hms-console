import type { FhirJsonCreatable, ResourceService } from "@/modules/shared/server/fhir/resource-service";
import type { Endpoint, TEndpointForm } from "../../entities/endpoint";

export type EndpointSortField = "name" | "lastUpdated";

/** What the application needs from Endpoint data (the "port"); the tenant comes from the actor's token. */
export type EndpointsService = ResourceService<Endpoint, TEndpointForm, EndpointSortField> & FhirJsonCreatable<Endpoint>;
