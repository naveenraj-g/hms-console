import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Practitioner } from "../../../entities/practitioner";
import type { PractitionersService } from "../../domain/practitioners.service";

/** One practitioner by id (NOT_FOUND when it does not exist). */
export const getPractitionerUseCase =
  (service: PractitionersService) =>
  (actor: Actor, id: string): Promise<Practitioner> =>
    service.get(actor, id);

export type GetPractitioner = ReturnType<typeof getPractitionerUseCase>;
