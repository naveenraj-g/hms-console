import type { Actor } from "@/modules/shared/entities/auth/actor";
import { AppError } from "@/modules/shared/server/errors";
import type { Note } from "../../../entities/note";
import type { VisitEncountersService } from "../../domain/encounters.service";
import type { NotesService } from "../../domain/notes.service";

/**
 * Starts the note of an appointment (asking again returns the one that exists). The visit's Encounter is found or started
 * first (the nurse's vitals may have started it) and the note keeps its id, so the accept writes everything to that one.
 * Failing to reach the Encounter never keeps the doctor from writing: the HMS server then starts one when the note is accepted.
 */
export const startNoteUseCase =
  (service: NotesService, encounters: VisitEncountersService) =>
  async (actor: Actor, input: { appointmentId?: string; stayId?: string; patientId: string; withAi: boolean }): Promise<Note> => {
    // The note of an inpatient stay: the stay's Encounter already exists and is the note's own; the HMS server checks it is this doctor's.
    if (input.stayId) return service.start(actor, { patientId: input.patientId, withAi: false, encounterId: input.stayId });
    let encounterId: string | undefined;
    try {
      encounterId = await encounters.ensure(actor, input.appointmentId ?? "", input.patientId);
    } catch (error) {
      if (!(error instanceof AppError)) throw error;
    }
    return service.start(actor, { appointmentId: input.appointmentId, patientId: input.patientId, withAi: input.withAi, encounterId });
  };
export type StartNote = ReturnType<typeof startNoteUseCase>;
