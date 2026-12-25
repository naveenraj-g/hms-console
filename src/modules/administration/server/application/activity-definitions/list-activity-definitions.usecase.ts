import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ActivityDefinition } from "../../../entities/activity-definition";
import type {
  ActivityDefinitionsService,
  ListActivityDefinitionsQuery,
} from "../../domain/activity-definitions.service";
import type { Page } from "../../domain/organizations.service";

/** Lists activity definitions (one page, matching the query). */
export const listActivityDefinitionsUseCase =
  (service: ActivityDefinitionsService) =>
  (actor: Actor, query: ListActivityDefinitionsQuery): Promise<Page<ActivityDefinition>> =>
    service.list(actor, query);

export type ListActivityDefinitions = ReturnType<typeof listActivityDefinitionsUseCase>;
