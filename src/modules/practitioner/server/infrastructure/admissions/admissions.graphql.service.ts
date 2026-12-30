import { unstable_rethrow } from "next/navigation";
import { logger } from "@/modules/shared/server/logging";
import type { Admission } from "@/modules/shared/entities/admission";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ConflictError, ForbiddenError, ValidationError } from "@/modules/shared/server/errors";
import { completeVisit, ensureVisitEncounter, participantId, readVisitAppointment } from "@/modules/shared/server/encounters/visit-encounter";
import { createStay, readStays, requireFreePlace, viewStay } from "@/modules/shared/server/encounters/inpatient";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { AdmissionRequest, AdmissionsService } from "../../domain/admissions.service";

/**
 * Writes the doctor's request through the gateway with the doctor's own token (needs `encounter:create|read` and
 * `location:read`). The visit's outpatient Encounter is found or started first: the new inpatient Encounter is part of it.
 */
export class AdmissionsGraphqlService implements AdmissionsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async listMine(actor: Actor, doctorId: string): Promise<Admission[]> {
    // The newest 100 stays of the clinic, then the doctor's own: the clinic has one or two doctors.
    return (await readStays(this.gateway, actor, [])).filter((stay) => stay.practitionerId === doctorId);
  }

  async findMine(actor: Actor, doctorId: string, id: string): Promise<Admission | null> {
    const found = await viewStay(this.gateway, actor, id);
    return found && found.entity.practitionerId === doctorId ? found.entity : null;
  }

  async openStay(actor: Actor, patientId: string): Promise<{ status: "planned" | "in-progress" } | null> {
    const stays = await readStays(this.gateway, actor, [
      { name: "patient", value: `Patient/${patientId}` },
      { name: "status", value: "planned,in-progress" },
    ]);
    // Being in the hospital matters more than a request that waits.
    const open = stays.find((stay) => stay.status === "in-progress") ?? stays.find((stay) => stay.status === "planned");
    return open ? { status: open.status as "planned" | "in-progress" } : null;
  }

  async request(actor: Actor, request: AdmissionRequest): Promise<string> {
    const appointment = await readVisitAppointment(this.gateway, actor, request.appointmentId);
    // The ids come from the browser: the visit must be this patient's and this doctor's own.
    if (participantId(appointment, "Patient") !== request.patientId) throw new ValidationError("The patient is not the appointment's patient");
    if (participantId(appointment, "Practitioner") !== request.doctor.id) throw new ForbiddenError("This is not your appointment");

    const visit = await ensureVisitEncounter(this.gateway, actor, appointment, request.patientId);
    const open = await readStays(this.gateway, actor, [
      { name: "part-of", value: `Encounter/${visit.id}` },
      { name: "status", value: "planned,in-progress" },
    ]);
    if (open.length > 0) throw new ConflictError("An admission has already been requested for this visit");

    const place = await requireFreePlace(this.gateway, actor, request.placeId);
    const id = await createStay(this.gateway, actor, {
      patientId: request.patientId,
      outpatientEncounterId: visit.id,
      practitionerId: request.doctor.id,
      practitionerName: request.doctor.name,
      place,
      status: "planned",
      plannedStart: request.plannedStart,
      plannedEnd: request.plannedEnd,
      reason: request.reason,
    });
    // The outpatient visit is over: its Encounter is finished and its Appointment fulfilled.
    // The admission is already saved, so a failure here is logged, not shown as a failed request (a retry would be refused).
    try {
      await completeVisit(this.gateway, actor, appointment, visit);
    } catch (error) {
      unstable_rethrow(error);
      logger.warn("The admission was saved but the visit could not be closed", { appointmentId: request.appointmentId, requestId: actor.requestId });
    }
    return id;
  }
}
