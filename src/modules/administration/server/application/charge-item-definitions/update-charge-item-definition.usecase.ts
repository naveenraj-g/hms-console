import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ChargeItemDefinition } from "../../../entities/charge-item-definition";
import type {
  ChargeItemDefinitionCommand,
  ChargeItemDefinitionsService,
} from "../../domain/charge-item-definitions.service";
import { normaliseChargeItemDefinition } from "./normalise-charge-item-definition";

/** Updates a charge item definition (normalised first). */
export const updateChargeItemDefinitionUseCase =
  (service: ChargeItemDefinitionsService) =>
  (actor: Actor, id: string, command: ChargeItemDefinitionCommand): Promise<ChargeItemDefinition> =>
    service.update(actor, id, normaliseChargeItemDefinition(command));

export type UpdateChargeItemDefinition = ReturnType<typeof updateChargeItemDefinitionUseCase>;

