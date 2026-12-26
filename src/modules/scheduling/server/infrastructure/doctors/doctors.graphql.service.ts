import { stripNulls } from "@/modules/shared/entities/fhir";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { DoctorOption } from "../../../entities/appointment";
import type { DoctorsService } from "../../domain/appointments.service";
import { asList, asRecord, asText, conceptText, humanName, keyOf } from "../fhir-json";
import { searchDoctors, type RoleNode } from "./doctor.documents";

const idOf = (reference?: string | null) => reference?.split("/")[1];

/**
 * Only roles whose code is `doctor` can be booked: the clinic's other staff (laboratory, billing, nurse, pharmacy) also have
 * PractitionerRoles, and none of them sees patients at the desk. A token search, so it matches the code in any code system.
 * It applies to the booking list AND to the re-read of the chosen doctor, so a hand-made request cannot book anyone else.
 */
const DOCTOR_ROLE_CODE = "doctor";

/** Doctors from the gateway: PractitionerRoles, with the practitioner, service and place read through `_include`. */
export class DoctorsGraphqlService implements DoctorsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: { id?: string; count: number }): Promise<DoctorOption[]> {
    const params = [{ name: "role", value: DOCTOR_ROLE_CODE }, ...(query.id ? [{ name: "_id", value: query.id }] : [{ name: "active", value: "true" }])];
    const data = await this.gateway.execute(searchDoctors({ params, count: query.count }), actor);
    const result = data.searchFhirPractitionerRoles;
    const included = new Map((result.included ?? []).map((resource) => [keyOf(resource), resource]));
    return result.practitionerRoles.map((role) => toDoctor(stripNulls(role), included));
  }
}

function toDoctor(role: RoleNode, included: Map<string, Record<string, unknown>>): DoctorOption {
  const practitionerRef = role.practitioner?.reference ?? "";
  const practitioner = asRecord(included.get(practitionerRef));
  const service = asRecord(included.get(role.healthcareService?.[0]?.reference ?? ""));
  const place = asRecord(included.get(role.location?.[0]?.reference ?? ""));
  const specialty = role.specialty?.[0];

  const category = asList(service.category).map(asRecord);
  return {
    id: role.id,
    practitionerId: idOf(practitionerRef) ?? "",
    name: humanName(practitioner.name) || role.practitioner?.display || practitionerRef,
    qualification: asList(practitioner.qualification)
      .map((item) => conceptText(asRecord(item).code))
      .filter(Boolean)
      .join(", "),
    languages: asList(practitioner.communication).map(conceptText).filter(Boolean),
    specialty: specialty as DoctorOption["specialty"],
    specialtyName: specialty ? conceptText(specialty) : "",
    serviceId: idOf(role.healthcareService?.[0]?.reference),
    serviceName: asText(service.name) || role.healthcareService?.[0]?.display || "",
    serviceCategory: category as DoctorOption["serviceCategory"],
    serviceType: asList(service.type) as DoctorOption["serviceType"],
    category: category.map(conceptText).filter(Boolean)[0] ?? "",
    locationId: idOf(role.location?.[0]?.reference),
    location: asText(place.name) || role.location?.[0]?.display || "",
  };
}
