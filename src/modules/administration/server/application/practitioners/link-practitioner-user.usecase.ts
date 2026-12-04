import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { UserLink } from "@/modules/shared/entities/fhir";
import type { PractitionersService } from "../../domain/practitioners.service";

/** Links a user to a practitioner, replacing any previous link. The gateway allows one practitioner per user in an organisation. */
export const linkPractitionerUserUseCase =
  (service: PractitionersService) =>
  (actor: Actor, id: string, userId: string): Promise<UserLink> =>
    service.linkUser(actor, id, userId.trim());

export type LinkPractitionerUser = ReturnType<typeof linkPractitionerUserUseCase>;
