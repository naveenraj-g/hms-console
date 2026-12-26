import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { PlanDefinition } from "../../../entities/plan-definition";
import type { PlanDefinitionsService } from "../../domain/plan-definitions.service";

/** Fetches one plan definition and its raw FHIR JSON for quick view. */
export const viewPlanDefinitionUseCase =
  (service: PlanDefinitionsService) =>
  (actor: Actor, id: string): Promise<ResourceView<PlanDefinition>> =>
    service.view(actor, id);

export type ViewPlanDefinition = ReturnType<typeof viewPlanDefinitionUseCase>;
