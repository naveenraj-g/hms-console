import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { PlanDefinition } from "../../../entities/plan-definition";
import type { ListPlanDefinitionsQuery, PlanDefinitionsService } from "../../domain/plan-definitions.service";
import type { Page } from "../../domain/organizations.service";

/** Lists plan definitions (one page, matching the query). */
export const listPlanDefinitionsUseCase =
  (service: PlanDefinitionsService) =>
  (actor: Actor, query: ListPlanDefinitionsQuery): Promise<Page<PlanDefinition>> =>
    service.list(actor, query);

export type ListPlanDefinitions = ReturnType<typeof listPlanDefinitionsUseCase>;
