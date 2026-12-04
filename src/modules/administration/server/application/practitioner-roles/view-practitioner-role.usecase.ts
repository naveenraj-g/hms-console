import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { PractitionerRole } from "../../../entities/practitioner-role";
import type { PractitionerRolesService } from "../../domain/practitioner-roles.service";

/** One practitioner role for the quick-view drawer: the record and its FHIR JSON (NOT_FOUND when it does not exist). */
export const viewPractitionerRoleUseCase =
  (service: PractitionerRolesService) =>
  (actor: Actor, id: string): Promise<ResourceView<PractitionerRole>> =>
    service.view(actor, id);

export type ViewPractitionerRole = ReturnType<typeof viewPractitionerRoleUseCase>;
