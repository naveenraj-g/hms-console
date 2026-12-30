import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { AdmissionsService } from "../../domain/admissions.service";

/** Whether the patient already has an inpatient stay asked for or going on: the consultation shows that instead of the Admit button. */
export const getOpenAdmissionUseCase = (admissions: AdmissionsService) => (actor: Actor, patientId: string) => admissions.openStay(actor, patientId);

export type GetOpenAdmission = ReturnType<typeof getOpenAdmissionUseCase>;
