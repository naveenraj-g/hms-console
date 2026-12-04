import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Practitioner, TPractitionerForm } from "../../../entities/practitioner";
import type { PractitionersService } from "../../domain/practitioners.service";
import { normalisePractitioner } from "./normalise-practitioner";

/** Updates a practitioner with everything the form holds; elements left empty are removed from the record. */
export const updatePractitionerUseCase =
  (service: PractitionersService) =>
  (actor: Actor, id: string, command: TPractitionerForm): Promise<Practitioner> =>
    service.update(actor, id, normalisePractitioner(command));

export type UpdatePractitioner = ReturnType<typeof updatePractitionerUseCase>;
