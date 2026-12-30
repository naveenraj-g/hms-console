import type { AdmissionInput } from "@/modules/shared/entities/admission";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ForbiddenError, ValidationError } from "@/modules/shared/server/errors";
import type { AdmissionsService } from "../../domain/admissions.service";
import type { VisitsService } from "../../domain/visits.service";

/**
 * The doctor asks for the patient to be admitted: a PLANNED inpatient Encounter (the coordinator admits when the patient
 * arrives), whatever the browser says about the mode. Only a doctor with a linked Practitioner record can ask.
 */
export const requestAdmissionUseCase =
  (admissions: AdmissionsService, visits: VisitsService) =>
  async (actor: Actor, input: AdmissionInput): Promise<{ id: string }> => {
    if (input.mode !== "planned" || !input.appointmentId) throw new ValidationError("A request is made from a visit and is always planned");
    const doctor = await visits.findMe(actor);
    if (!doctor) throw new ForbiddenError("Your account is not linked to a practitioner");
    const id = await admissions.request(actor, { ...input, appointmentId: input.appointmentId, doctor });
    return { id };
  };

export type RequestAdmission = ReturnType<typeof requestAdmissionUseCase>;
