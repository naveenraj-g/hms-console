import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { Practitioner } from "../../../entities/practitioner";
import type { PractitionersService } from "../../domain/practitioners.service";

/** One practitioner for the quick-view drawer: the record and its FHIR JSON (NOT_FOUND when it does not exist). */
export const viewPractitionerUseCase =
  (service: PractitionersService) =>
  (actor: Actor, id: string): Promise<ResourceView<Practitioner>> =>
    service.view(actor, id);

export type ViewPractitioner = ReturnType<typeof viewPractitionerUseCase>;
