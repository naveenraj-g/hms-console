import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ObservationDefinition } from "../../../entities/observation-definition";
import type {
  ListObservationDefinitionsQuery,
  ObservationDefinitionsService,
} from "../../domain/observation-definitions.service";
import type { Page } from "../../domain/organizations.service";

/** Lists observation definitions (one page, matching the query). */
export const listObservationDefinitionsUseCase =
  (service: ObservationDefinitionsService) =>
  (actor: Actor, query: ListObservationDefinitionsQuery): Promise<Page<ObservationDefinition>> =>
    service.list(actor, query);

export type ListObservationDefinitions = ReturnType<typeof listObservationDefinitionsUseCase>;
