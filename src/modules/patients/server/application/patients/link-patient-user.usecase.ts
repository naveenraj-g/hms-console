import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { UserLink } from "@/modules/shared/entities/fhir";
import type { PatientsService } from "../../domain/patients.service";

/** Links a user to a patient, replacing any previous link. The gateway allows one patient per user in an organisation. */
export const linkPatientUserUseCase =
  (service: PatientsService) =>
  (actor: Actor, id: string, userId: string): Promise<UserLink> =>
    service.linkUser(actor, id, userId.trim());

export type LinkPatientUser = ReturnType<typeof linkPatientUserUseCase>;
