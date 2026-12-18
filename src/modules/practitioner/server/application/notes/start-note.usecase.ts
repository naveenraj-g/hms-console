import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Note } from "../../../entities/note";
import type { NotesService } from "../../domain/notes.service";

/** Starts the note of an appointment (asking again returns the one that exists). */
export const startNoteUseCase =
  (service: NotesService) =>
  (actor: Actor, input: { appointmentId: string; patientId: string; withAi: boolean }): Promise<Note> =>
    service.start(actor, input);
export type StartNote = ReturnType<typeof startNoteUseCase>;
