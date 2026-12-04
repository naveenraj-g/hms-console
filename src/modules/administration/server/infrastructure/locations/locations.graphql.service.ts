import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { ADDRESS_KEYS, IDENTIFIER_KEYS, TELECOM_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { Location } from "../../../entities/location";
import type { ListLocationsQuery, LocationCommand, LocationsService } from "../../domain/locations.service";
import type { Page } from "../../domain/organizations.service";
import { createLocation, deleteLocation, getLocation, searchLocations, updateLocation } from "./location.documents";
import { toFhirInput, toFhirPatch, toFhirSort, toLocation } from "./location.mapper";

/**
 * Where FHIR errors that name an element land on the form (FHIR path without the resource type, `*` = list
 * index, carried into the form path in order). Anything not listed is shown above the form instead.
 */
const FIELD_MAP: Record<string, string> = {
  name: "name",
  status: "status",
  mode: "mode",
  description: "description",
  availabilityExceptions: "availabilityExceptions",
  "alias.*": "aliases.*.value",
  operationalStatus: "operationalStatus",
  "operationalStatus.code": "operationalStatus",
  "operationalStatus.system": "operationalStatus",
  "type.*": "types.*",
  "type.*.text": "types.*",
  "type.*.coding.*": "types.*",
  "type.*.coding.*.code": "types.*",
  physicalType: "physicalType",
  "physicalType.coding.*.code": "physicalType",
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
  ...elements("telecom.*", "telecoms.*", TELECOM_KEYS),
  ...elements("address", "address", ADDRESS_KEYS),
  "address.line": "address.line",
  "address.line.*": "address.line",
  ...elements("position", "position", ["latitude", "longitude", "altitude"]),
  managingOrganization: "managingOrganization.reference",
  "managingOrganization.reference": "managingOrganization.reference",
  partOf: "partOf.reference",
  "partOf.reference": "partOf.reference",
  ...elements("hoursOfOperation.*", "hours.*", ["daysOfWeek", "allDay", "openingTime", "closingTime"]),
  "hoursOfOperation.*.daysOfWeek.*": "hours.*.daysOfWeek",
  "endpoint.*": "endpoints.*.reference",
  "endpoint.*.reference": "endpoints.*.reference",
};

/** Locations from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class LocationsGraphqlService implements LocationsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListLocationsQuery): Promise<Page<Location>> {
    const data = await this.gateway.execute(
      searchLocations({
        // Matches anywhere in the name ("contains"), not only the start.
        params: query.search ? [{ name: "name:contains", value: query.search }] : undefined,
        // Several statuses separated by a comma mean "any of them" in FHIR search.
        status: query.statuses.length > 0 ? query.statuses.join(",") : undefined,
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: toFhirSort(query.sort),
      }),
      actor,
    );
    const result = data.searchFhirLocations;
    return { items: result.locations.map(toLocation), total: result.total ?? result.locations.length };
  }

  async get(actor: Actor, id: string): Promise<Location> {
    const data = await this.gateway.execute(getLocation(id), actor);
    if (!data.getFhirLocation) throw new NotFoundError();
    return toLocation(data.getFhirLocation);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<Location>> {
    const data = await this.gateway.execute(getLocation(id), actor);
    const node = data.getFhirLocation;
    if (!node) throw new NotFoundError();
    return { entity: toLocation(node), fhir: toFhirJson("Location", node) };
  }

  async create(actor: Actor, command: LocationCommand): Promise<Location> {
    const data = await this.gateway.execute(createLocation(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toLocation(data.createFhirLocation);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Location> {
    // No field map: the FHIR server's errors keep their element paths (there is no form to put them on).
    const data = await this.gateway.execute(createLocation(resource), actor);
    return toLocation(data.createFhirLocation);
  }

  async update(actor: Actor, id: string, command: LocationCommand): Promise<Location> {
    const data = await this.gateway.execute(updateLocation(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toLocation(data.updateFhirLocation);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteLocation(id), actor);
  }
}
