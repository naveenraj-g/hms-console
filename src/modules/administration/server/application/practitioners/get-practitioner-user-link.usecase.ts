import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { UserLink } from "@/modules/shared/entities/fhir";
import type { PractitionersService } from "../../domain/practitioners.service";

/** Which user is linked to a practitioner (the user id, or null when the practitioner is not linked). */
export const getPractitionerUserLinkUseCase =
  (service: PractitionersService) =>
  (actor: Actor, id: string): Promise<UserLink> =>
    service.getUserLink(actor, id);

export type GetPractitionerUserLink = ReturnType<typeof getPractitionerUserLinkUseCase>;
