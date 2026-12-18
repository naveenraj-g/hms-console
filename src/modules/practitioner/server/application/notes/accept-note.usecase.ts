import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Note } from "../../../entities/note";
import type { NotesService } from "../../domain/notes.service";

/** Writes the note to the patient record (a new version when it was accepted before). Returns the note as it is now. */
export const acceptNoteUseCase =
  (service: NotesService) =>
  async (actor: Actor, input: { noteId: number; idempotencyKey: string; changeReason?: string }): Promise<Note> => {
    await service.accept(actor, input.noteId, { idempotencyKey: input.idempotencyKey, changeReason: input.changeReason?.trim() || undefined });
    return service.get(actor, input.noteId);
  };
export type AcceptNote = ReturnType<typeof acceptNoteUseCase>;
