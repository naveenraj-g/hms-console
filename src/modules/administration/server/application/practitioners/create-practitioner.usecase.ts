import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Practitioner, TPractitionerForm } from "../../../entities/practitioner";
import type { PractitionersService } from "../../domain/practitioners.service";
import { normalisePractitioner } from "./normalise-practitioner";

/** Creates a practitioner (see `normalisePractitioner` for the rules applied first). */
export const createPractitionerUseCase =
  (service: PractitionersService) =>
  (actor: Actor, command: TPractitionerForm): Promise<Practitioner> =>
    service.create(actor, normalisePractitioner(command));

export type CreatePractitioner = ReturnType<typeof createPractitionerUseCase>;
