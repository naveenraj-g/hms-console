import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { Patient } from "../../../entities/patient";
import type { PatientsService } from "../../domain/patients.service";

/** One patient for the quick-view drawer: the record and its FHIR JSON (NOT_FOUND when it does not exist). */
export const viewPatientUseCase =
  (service: PatientsService) =>
  (actor: Actor, id: string): Promise<ResourceView<Patient>> =>
    service.view(actor, id);

export type ViewPatient = ReturnType<typeof viewPatientUseCase>;
