import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { SpecimenDefinition } from "../../../entities/specimen-definition";
import type { SpecimenDefinitionsService } from "../../domain/specimen-definitions.service";

/** Fetches one specimen definition and its raw FHIR JSON for quick view. */
export const viewSpecimenDefinitionUseCase =
  (service: SpecimenDefinitionsService) =>
  (actor: Actor, id: string): Promise<ResourceView<SpecimenDefinition>> =>
    service.view(actor, id);

export type ViewSpecimenDefinition = ReturnType<typeof viewSpecimenDefinitionUseCase>;

