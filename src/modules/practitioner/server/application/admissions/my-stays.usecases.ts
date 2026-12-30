import type { Actor } from "@/modules/shared/entities/auth/actor";
import { FHIR_ID } from "@/modules/shared/entities/fhir/fhir-id";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { AdmissionsService } from "../../domain/admissions.service";

/** The inpatient stays this doctor asked for. `doctorId` is the caller's own (from `GetMe`), never something the browser sent. */
export const listMyStaysUseCase =
  (admissions: AdmissionsService) =>
  (actor: Actor, doctorId: string) =>
    admissions.listMine(actor, doctorId);

/** One of the doctor's stays; any other stay is "not found", as an appointment of another doctor is. */
export const getMyStayUseCase =
  (admissions: AdmissionsService) =>
  async (actor: Actor, doctorId: string, id: string) => {
    if (!FHIR_ID.test(id)) throw new NotFoundError("This stay was not found");
    const stay = await admissions.findMine(actor, doctorId, id);
    if (!stay) throw new NotFoundError("This stay was not found");
    return stay;
  };

export type ListMyStays = ReturnType<typeof listMyStaysUseCase>;
export type GetMyStay = ReturnType<typeof getMyStayUseCase>;
