import type { Actor } from "@/modules/shared/entities/auth/actor";
import { boundedQuery, type ListQuery, type Page } from "@/modules/shared/server/fhir/resource-service";
import type { PractitionerRole } from "../../../entities/practitioner-role";
import type { PractitionerRolesService, PractitionerRoleSortField } from "../../domain/practitioner-roles.service";

/** Lists practitionerRoles; the search text is trimmed and the page and page size are kept within bounds. */
export const listPractitionerRolesUseCase =
  (service: PractitionerRolesService) =>
  (actor: Actor, query: ListQuery<PractitionerRoleSortField>): Promise<Page<PractitionerRole>> =>
    service.list(actor, boundedQuery(query));

export type ListPractitionerRoles = ReturnType<typeof listPractitionerRolesUseCase>;
