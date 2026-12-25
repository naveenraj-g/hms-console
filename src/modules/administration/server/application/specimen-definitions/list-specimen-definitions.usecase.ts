import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { SpecimenDefinition } from "../../../entities/specimen-definition";
import type {
  ListSpecimenDefinitionsQuery,
  SpecimenDefinitionsService,
} from "../../domain/specimen-definitions.service";
import type { Page } from "../../domain/organizations.service";

/** Lists specimen definitions (one page, matching the query). */
export const listSpecimenDefinitionsUseCase =
  (service: SpecimenDefinitionsService) =>
  (actor: Actor, query: ListSpecimenDefinitionsQuery): Promise<Page<SpecimenDefinition>> =>
    service.list(actor, query);

export type ListSpecimenDefinitions = ReturnType<typeof listSpecimenDefinitionsUseCase>;

