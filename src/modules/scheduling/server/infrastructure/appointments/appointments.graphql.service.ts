import { stripNulls } from "@/modules/shared/entities/fhir";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { toSortParam, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import { APPOINTMENT_STATUSES, type AppointmentSortField } from "../../../entities/appointment";
import { VISIT_TYPES } from "../../../entities/booking/directory";
import type { Appointment, AppointmentStatus, CodeableConcept } from "../../../entities/booking/fhir";
import type { AppointmentsService } from "../../domain/appointments.service";
import { humanName, keyOf } from "../fhir-json";
import { createAppointment, searchAppointments, updateAppointment, type AppointmentNode } from "./appointment.documents";

const STATUSES: readonly string[] = APPOINTMENT_STATUSES;

/** The filters of the list as FHIR search parameters: several values of one filter mean "any of them" (a comma). */
function searchParams(query: ListQuery<AppointmentSortField>, patientId?: string) {
  const params: { name: string; value: string }[] = [];
  if (patientId) params.push({ name: "patient", value: `Patient/${patientId}` });
  const status = (query.filters.status ?? []).filter((value) => STATUSES.includes(value));
  if (status.length > 0) params.push({ name: "status", value: status.join(",") });
  const types = (query.filters.visitType ?? []).filter((value) => (VISIT_TYPES as readonly string[]).includes(value));
  if (types.length > 0) params.push({ name: "appointment-type", value: types.join(",") });
  return params;
}

/** Appointments from the gateway over GraphQL: knows the documents and the FHIR shape, nothing about pages or forms. */
export class AppointmentsGraphqlService implements AppointmentsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<AppointmentSortField>, patientId?: string): Promise<Page<Appointment>> {
    const data = await this.gateway.execute(
      searchAppointments({
        params: searchParams(query, patientId),
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: toSortParam(query.sort, { start: "date" }),
      }),
      actor,
    );
    const result = data.searchFhirAppointments;
    // The appointment holds only a link to its patient: the name comes from the patient read in the same request.
    const names = new Map((result.included ?? []).map((resource) => [keyOf(resource), humanName(resource.name)]));
    const items = result.appointments.flatMap((node) => {
      const appointment = toAppointment(node, names);
      return appointment ? [appointment] : [];
    });
    return { items, total: result.total ?? items.length };
  }

  async create(actor: Actor, resource: Record<string, unknown>): Promise<Appointment> {
    const data = await this.gateway.execute(createAppointment(resource), actor);
    return toAppointment(data.createFhirAppointment, new Map())!;
  }

  async update(actor: Actor, id: string, patch: Record<string, unknown>): Promise<Appointment> {
    const data = await this.gateway.execute(updateAppointment(id, patch), actor);
    return toAppointment(data.updateFhirAppointment, new Map())!;
  }
}

/**
 * The gateway's node in the shape the screens read (FHIR R4 Appointment). An appointment with no start (proposed,
 * waitlisted) has nothing to show on a day list, so it is left out. Statuses the screens do not know are shown as
 * booked.
 */
function toAppointment(raw: AppointmentNode, patientNames: Map<string, string>): Appointment | null {
  const node = stripNulls(raw);
  const start = node.start ?? node.created;
  if (!start || node.status === "entered-in-error") return null;
  const concepts = (list?: CodeableConcept[]) => (list && list.length > 0 ? list : undefined);
  return {
    resourceType: "Appointment",
    id: node.id,
    status: (STATUSES.includes(node.status) ? node.status : "booked") as AppointmentStatus,
    serviceCategory: concepts(node.serviceCategory as CodeableConcept[] | undefined),
    specialty: concepts(node.specialty as CodeableConcept[] | undefined),
    appointmentType: node.appointmentType as CodeableConcept | undefined,
    reasonCode: concepts(node.reasonCode as CodeableConcept[] | undefined),
    cancelationReason: node.cancelationReason as CodeableConcept | undefined,
    start,
    end: node.end ?? start,
    ...(node.minutesDuration ? { minutesDuration: node.minutesDuration } : {}),
    created: node.created ?? start,
    participant: (node.participant ?? []).flatMap((item) => {
      const reference = item.actor?.reference;
      if (!reference) return [];
      const display = item.actor?.display ?? patientNames.get(reference);
      return [{ actor: { reference, ...(display ? { display } : {}) }, required: "required" as const, status: "accepted" as const }];
    }),
  };
}
