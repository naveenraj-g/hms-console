import type { Actor } from "@/modules/shared/entities/auth/actor";
import { assertNoDependencies } from "@/modules/shared/server/fhir/dependencies";
import type { ChargeItemDefinitionsService } from "../../domain/charge-item-definitions.service";

/** Deletes a charge item definition by id; refused while it is still active (billing prices orders with it), so it is retired first. */
export const deleteChargeItemDefinitionUseCase =
  (service: ChargeItemDefinitionsService) =>
  async (actor: Actor, id: string): Promise<void> => {
    await assertNoDependencies(service, actor, id, "delete");
    return service.delete(actor, id);
  };

export type DeleteChargeItemDefinition = ReturnType<typeof deleteChargeItemDefinitionUseCase>;
