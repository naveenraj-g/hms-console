import { stripNulls } from "@/modules/shared/entities/fhir";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { toSortParam, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import { APPOINTMENT_STATUSES, scopeSearch, type AppointmentScope, type AppointmentSortField } from "../../../entities/appointment";
import { VISIT_TYPES, clinicDate } from "../../../entities/booking/directory";
import type { Appointment, AppointmentStatus, CodeableConcept } from "../../../entities/booking/fhir";
import type { AppointmentsService } from "../../domain/appointments.service";
import { asList, asRecord, asText, humanName, keyOf, type Raw } from "../fhir-json";
import { createAppointment, searchAppointments, updateAppointment, type AppointmentNode } from "./appointment.documents";

const STATUSES: readonly string[] = APPOINTMENT_STATUSES;

/** The filters of the list as FHIR search parameters: several values of one filter mean "any of them" (a comma). */
function searchParams(query: ListQuery<AppointmentSortField>, patientId?: string, scope?: AppointmentScope) {
  const params: { name: string; value: string }[] = [];
  if (patientId) params.push({ name: "patient", value: `Patient/${patientId}` });
  // One box for the patient: text with a digit is an identifier (the medical record number), anything else a name,
  // both searched on the patient the appointment points to (a chained search, done by the FHIR server).
  const text = query.search.replace(/[|,$]/g, " ").trim();
  if (text) params.push(/\d/.test(text) ? { name: "patient.identifier", value: text } : { name: "patient.name:contains", value: text });
  const where: { dates: string[]; statuses?: readonly string[] } = scope ? scopeSearch(scope, clinicDate(Date.now())) : { dates: [] };
  for (const value of where.dates) params.push({ name: "date", value });
  // A tab only holds some statuses (today: booked and arrived, done: completed and cancelled): a status filter can narrow that, never widen it.
  const status = (query.filters.status ?? []).filter((value) => STATUSES.includes(value) && (!where.statuses || where.statuses.includes(value)));
  if (where.statuses && status.length === 0) status.push(...where.statuses);
  if (status.length > 0) params.push({ name: "status", value: status.join(",") });
  const types = (query.filters.visitType ?? []).filter((value) => (VISIT_TYPES as readonly string[]).includes(value));
  if (types.length > 0) params.push({ name: "appointment-type", value: types.join(",") });
  return params;
}

type PatientInfo = { name: string; mr: string };

/** The patient's medical record number: the identifier typed MR (v2-0203). Empty when the patient has none. */
function medicalRecordNumber(patient: Raw): string {
  const mr = asList(patient.identifier).find((item) => asList(asRecord(asRecord(item).type).coding).some((coding) => asText(asRecord(coding).code) === "MR"));
  return asText(asRecord(mr).value);
}

/** Appointments from the gateway over GraphQL: knows the documents and the FHIR shape, nothing about pages or forms. */
export class AppointmentsGraphqlService implements AppointmentsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<AppointmentSortField>, patientId?: string, scope?: AppointmentScope): Promise<Page<Appointment>> {
    const data = await this.gateway.execute(
      searchAppointments({
        params: searchParams(query, patientId, scope),
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: toSortParam(query.sort, { start: "date" }),
      }),
      actor,
    );
    const result = data.searchFhirAppointments;
    // The appointment holds only a link to its patient: the name comes from the patient read in the same request.
    const names = new Map((result.included ?? []).map((resource) => [keyOf(resource), { name: humanName(resource.name), mr: medicalRecordNumber(resource) }]));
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
function toAppointment(raw: AppointmentNode, patients: Map<string, PatientInfo>): Appointment | null {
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
      const patient = patients.get(reference);
      const display = item.actor?.display ?? patient?.name;
      return [{ actor: { reference, ...(display ? { display } : {}), ...(patient?.mr ? { identifier: { value: patient.mr } } : {}) }, required: "required" as const, status: "accepted" as const }];
    }),
  };
}
