import type { Actor } from "@/modules/shared/entities/auth/actor";
import { clampLimit } from "@/modules/shared/server/fhir/resource-service";
import type { PractitionerRolesService } from "../../domain/practitioner-roles.service";
import {
  toPractitionerRoleOption,
  type PractitionerRoleOption,
} from "../../interface-adapters/practitioner-roles/practitioner-role.option";

/** The first practitioner roles matching the typed text, as links for a "pick one" field. */
export const searchPractitionerRoleOptionsUseCase =
  (service: PractitionerRolesService) =>
  async (actor: Actor, text: string, limit = 20): Promise<PractitionerRoleOption[]> => {
    const page = await service.list(actor, {
      search: text.trim().slice(0, 80),
      filters: {},
      page: 1,
      pageSize: clampLimit(limit),
    });
    return page.items.map(toPractitionerRoleOption);
  };

export type SearchPractitionerRoleOptions = ReturnType<typeof searchPractitionerRoleOptionsUseCase>;
