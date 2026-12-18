import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Soap } from "../../../entities/note";
import type { NotesService } from "../../domain/notes.service";

/** Saves the SOAP draft and returns its new version. Autosave calls this; it never touches the patient record. */
export const saveDraftUseCase =
  (service: NotesService) =>
  (actor: Actor, input: { noteId: number; soap: Soap; expectedVersion: number }): Promise<number> =>
    service.saveDraft(actor, input.noteId, input.soap, input.expectedVersion);
export type SaveDraft = ReturnType<typeof saveDraftUseCase>;
