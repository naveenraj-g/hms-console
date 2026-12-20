import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ValidationError } from "@/modules/shared/server/errors";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { ensureVisitEncounter, participantId, readVisitAppointment } from "@/modules/shared/server/encounters/visit-encounter";
import type { VisitEncountersService } from "../../domain/encounters.service";

/** Finds or starts the visit's Encounter through the gateway, with the doctor's own token (needs `encounter:create|read`). */
export class VisitEncountersGraphqlService implements VisitEncountersService {
  constructor(private readonly gateway: GraphQLClient) {}

  async ensure(actor: Actor, appointmentId: string, patientId: string): Promise<string> {
    const appointment = await readVisitAppointment(this.gateway, actor, appointmentId);
    // The patient id comes from the browser: the encounter must be for the appointment's own patient.
    if (participantId(appointment, "Patient") !== patientId) throw new ValidationError("The patient is not the appointment's patient");
    return (await ensureVisitEncounter(this.gateway, actor, appointment, patientId)).id;
  }
}
