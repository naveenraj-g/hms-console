import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import { IDENTIFIER_KEYS, PERIOD_KEYS, TELECOM_KEYS, elements } from "@/modules/shared/server/fhir/field-map";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { HealthcareService } from "../../../entities/healthcare-service";
import type {
  HealthcareServiceCommand,
  HealthcareServicesService,
  ListHealthcareServicesQuery,
} from "../../domain/healthcare-services.service";
import type { Page } from "../../domain/organizations.service";
import {
  createHealthcareService,
  deleteHealthcareService,
  getHealthcareService,
  searchHealthcareServices,
  updateHealthcareService,
} from "./healthcare-service.documents";
import { toFhirInput, toFhirPatch, toFhirSort, toHealthcareService } from "./healthcare-service.mapper";

/** A list of codeable concepts: an error on the concept, its text or one of its codings lands on the one form row. */
const concept = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}.*`]: `${form}.*`,
  [`${fhir}.*.text`]: `${form}.*`,
  [`${fhir}.*.coding.*`]: `${form}.*`,
  [`${fhir}.*.coding.*.code`]: `${form}.*`,
});

const reference = (fhir: string, form: string): Record<string, string> => ({
  [`${fhir}.*`]: `${form}.*.reference`,
  [`${fhir}.*.reference`]: `${form}.*.reference`,
});

/**
 * Where FHIR errors that name an element land on the form (FHIR path without the resource type, `*` = list
 * index, carried into the form path in order). Anything not listed is shown above the form instead.
 */
const FIELD_MAP: Record<string, string> = {
  name: "name",
  active: "active",
  comment: "comment",
  extraDetails: "extraDetails",
  appointmentRequired: "appointmentRequired",
  availabilityExceptions: "availabilityExceptions",
  providedBy: "providedBy.reference",
  "providedBy.reference": "providedBy.reference",
  ...concept("category", "categories"),
  ...concept("type", "types"),
  ...concept("specialty", "specialties"),
  ...concept("program", "programs"),
  ...concept("characteristic", "characteristics"),
  ...concept("communication", "communications"),
  ...concept("referralMethod", "referralMethods"),
  ...concept("serviceProvisionCode", "serviceProvisionCodes"),
  "eligibility.*": "eligibility.*.code",
  "eligibility.*.code": "eligibility.*.code",
  "eligibility.*.comment": "eligibility.*.comment",
  ...reference("location", "locations"),
  ...reference("coverageArea", "coverageAreas"),
  ...reference("endpoint", "endpoints"),
  ...elements("identifier.*", "identifiers.*", IDENTIFIER_KEYS),
  "identifier.*.type": "identifiers.*.type",
  ...elements("telecom.*", "telecoms.*", TELECOM_KEYS),
  "availableTime.*.daysOfWeek": "availableTimes.*.daysOfWeek",
  "availableTime.*.daysOfWeek.*": "availableTimes.*.daysOfWeek",
  "availableTime.*.allDay": "availableTimes.*.allDay",
  "availableTime.*.availableStartTime": "availableTimes.*.startTime",
  "availableTime.*.availableEndTime": "availableTimes.*.endTime",
  "notAvailable.*.description": "notAvailable.*.description",
  ...elements("notAvailable.*", "notAvailable.*", PERIOD_KEYS.map((key) => key.replace("period.", "during."))),
  "notAvailable.*.during.start": "notAvailable.*.during.start",
  "notAvailable.*.during.end": "notAvailable.*.during.end",
};

/** Services from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class HealthcareServicesGraphqlService implements HealthcareServicesService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListHealthcareServicesQuery): Promise<Page<HealthcareService>> {
    const params: { name: string; value: string }[] = [];
    // Matches anywhere in the name ("contains"), not only the start.
    if (query.search) params.push({ name: "name:contains", value: query.search });
    // Both values selected is the same as no filter; one value is a FHIR token search.
    if (query.active.length === 1) params.push({ name: "active", value: String(query.active[0]) });

    const data = await this.gateway.execute(
      searchHealthcareServices({
        params: params.length > 0 ? params : undefined,
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: toFhirSort(query.sort),
      }),
      actor,
    );
    const result = data.searchFhirHealthcareServices;
    return { items: result.healthcareServices.map(toHealthcareService), total: result.total ?? result.healthcareServices.length };
  }

  async get(actor: Actor, id: string): Promise<HealthcareService> {
    const data = await this.gateway.execute(getHealthcareService(id), actor);
    if (!data.getFhirHealthcareService) throw new NotFoundError();
    return toHealthcareService(data.getFhirHealthcareService);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<HealthcareService>> {
    const data = await this.gateway.execute(getHealthcareService(id), actor);
    const node = data.getFhirHealthcareService;
    if (!node) throw new NotFoundError();
    return { entity: toHealthcareService(node), fhir: toFhirJson("HealthcareService", node) };
  }

  async create(actor: Actor, command: HealthcareServiceCommand): Promise<HealthcareService> {
    const data = await this.gateway.execute(createHealthcareService(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toHealthcareService(data.createFhirHealthcareService);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<HealthcareService> {
    // No field map: the FHIR server's errors keep their element paths (there is no form to put them on).
    const data = await this.gateway.execute(createHealthcareService(resource), actor);
    return toHealthcareService(data.createFhirHealthcareService);
  }

  async update(actor: Actor, id: string, command: HealthcareServiceCommand): Promise<HealthcareService> {
    const data = await this.gateway.execute(updateHealthcareService(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toHealthcareService(data.updateFhirHealthcareService);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deleteHealthcareService(id), actor);
  }
}
