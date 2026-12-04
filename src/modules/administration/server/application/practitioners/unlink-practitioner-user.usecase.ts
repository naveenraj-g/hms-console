import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PractitionersService } from "../../domain/practitioners.service";

/** Clears the user link of a practitioner. Safe to repeat; the practitioner record itself is untouched. */
export const unlinkPractitionerUserUseCase =
  (service: PractitionersService) =>
  (actor: Actor, id: string): Promise<void> =>
    service.unlinkUser(actor, id);

export type UnlinkPractitionerUser = ReturnType<typeof unlinkPractitionerUserUseCase>;
