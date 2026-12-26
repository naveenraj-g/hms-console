import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { ChargeItemDefinition } from "../../../entities/charge-item-definition";
import type { ChargeItemDefinitionsService } from "../../domain/charge-item-definitions.service";

/** Fetches one charge item definition and its raw FHIR JSON for quick view. */
export const viewChargeItemDefinitionUseCase =
  (service: ChargeItemDefinitionsService) =>
  (actor: Actor, id: string): Promise<ResourceView<ChargeItemDefinition>> =>
    service.view(actor, id);

export type ViewChargeItemDefinition = ReturnType<typeof viewChargeItemDefinitionUseCase>;

