import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { SpecimenDefinition } from "../../../entities/specimen-definition";
import type { SpecimenDefinitionCommand, SpecimenDefinitionsService } from "../../domain/specimen-definitions.service";
import { normaliseSpecimenDefinition } from "./normalise-specimen-definition";

/** Updates a specimen definition (normalised first). */
export const updateSpecimenDefinitionUseCase =
  (service: SpecimenDefinitionsService) =>
  (actor: Actor, id: string, command: SpecimenDefinitionCommand): Promise<SpecimenDefinition> =>
    service.update(actor, id, normaliseSpecimenDefinition(command));

export type UpdateSpecimenDefinition = ReturnType<typeof updateSpecimenDefinitionUseCase>;

