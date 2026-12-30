import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Note } from "../../../entities/note";
import type { NotesService } from "../../domain/notes.service";

/** The note of an appointment, or null when the doctor has not started it. */
export const getNoteUseCase =
  (service: NotesService) =>
  (actor: Actor, appointmentId: string): Promise<Note | null> =>
    service.find(actor, appointmentId);
export type GetNote = ReturnType<typeof getNoteUseCase>;

/** The note of an inpatient stay, or null when the doctor has not started it. */
export const getStayNoteUseCase =
  (service: NotesService) =>
  (actor: Actor, stayId: string): Promise<Note | null> =>
    service.findForStay(actor, stayId);
export type GetStayNote = ReturnType<typeof getStayNoteUseCase>;
