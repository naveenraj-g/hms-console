import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { UserLink } from "@/modules/shared/entities/fhir";
import type { PatientsService } from "../../domain/patients.service";

/** Which user is linked to a patient (the user id, or null when the patient is not linked). */
export const getPatientUserLinkUseCase =
  (service: PatientsService) =>
  (actor: Actor, id: string): Promise<UserLink> =>
    service.getUserLink(actor, id);

export type GetPatientUserLink = ReturnType<typeof getPatientUserLinkUseCase>;
