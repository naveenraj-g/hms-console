import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { SpecimenDefinition } from "../../../entities/specimen-definition";
import type { SpecimenDefinitionsService } from "../../domain/specimen-definitions.service";

/** Fetches one specimen definition by id for editing. */
export const getSpecimenDefinitionUseCase =
  (service: SpecimenDefinitionsService) =>
  (actor: Actor, id: string): Promise<SpecimenDefinition> =>
    service.get(actor, id);

export type GetSpecimenDefinition = ReturnType<typeof getSpecimenDefinitionUseCase>;

