import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { SpecimenDefinition } from "../../../entities/specimen-definition";
import type { SpecimenDefinitionCommand, SpecimenDefinitionsService } from "../../domain/specimen-definitions.service";
import { normaliseSpecimenDefinition } from "./normalise-specimen-definition";

/** Creates a specimen definition (normalised first). */
export const createSpecimenDefinitionUseCase =
  (service: SpecimenDefinitionsService) =>
  (actor: Actor, command: SpecimenDefinitionCommand): Promise<SpecimenDefinition> =>
    service.create(actor, normaliseSpecimenDefinition(command));

export type CreateSpecimenDefinition = ReturnType<typeof createSpecimenDefinitionUseCase>;

