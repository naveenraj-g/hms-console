import type { Actor } from "@/modules/shared/entities/auth/actor";
import { assertNoDependencies } from "@/modules/shared/server/fhir/dependencies";
import type { SpecimenDefinitionsService } from "../../domain/specimen-definitions.service";

/** Deletes a specimen definition by id; refused while any test (ActivityDefinition) asks for this specimen. */
export const deleteSpecimenDefinitionUseCase =
  (service: SpecimenDefinitionsService) =>
  async (actor: Actor, id: string): Promise<void> => {
    await assertNoDependencies(service, actor, id, "delete");
    return service.delete(actor, id);
  };

export type DeleteSpecimenDefinition = ReturnType<typeof deleteSpecimenDefinitionUseCase>;

