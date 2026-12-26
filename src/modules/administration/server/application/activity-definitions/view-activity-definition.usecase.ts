import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { ActivityDefinition } from "../../../entities/activity-definition";
import type { ActivityDefinitionsService } from "../../domain/activity-definitions.service";

/** Fetches one activity definition and its raw FHIR JSON for quick view. */
export const viewActivityDefinitionUseCase =
  (service: ActivityDefinitionsService) =>
  (actor: Actor, id: string): Promise<ResourceView<ActivityDefinition>> =>
    service.view(actor, id);

export type ViewActivityDefinition = ReturnType<typeof viewActivityDefinitionUseCase>;
