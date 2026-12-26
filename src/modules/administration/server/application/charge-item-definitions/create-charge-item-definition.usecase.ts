import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ChargeItemDefinition } from "../../../entities/charge-item-definition";
import type {
  ChargeItemDefinitionCommand,
  ChargeItemDefinitionsService,
} from "../../domain/charge-item-definitions.service";
import { normaliseChargeItemDefinition } from "./normalise-charge-item-definition";

/** Creates a charge item definition (normalised first). */
export const createChargeItemDefinitionUseCase =
  (service: ChargeItemDefinitionsService) =>
  (actor: Actor, command: ChargeItemDefinitionCommand): Promise<ChargeItemDefinition> =>
    service.create(actor, normaliseChargeItemDefinition(command));

export type CreateChargeItemDefinition = ReturnType<typeof createChargeItemDefinitionUseCase>;

