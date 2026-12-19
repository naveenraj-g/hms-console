import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { ItemData, Note, NoteKind } from "../../../entities/note";
import type { NotesService } from "../../domain/notes.service";

/** Adds an item the doctor wrote. Returns the note as it is now. */
export const addItemUseCase =
  (service: NotesService) =>
  async (actor: Actor, input: { noteId: number; key: string; kind: NoteKind; data: ItemData }): Promise<Note> => {
    await service.addItem(actor, input.noteId, { key: input.key, kind: input.kind, data: input.data });
    return service.get(actor, input.noteId);
  };
export type AddItem = ReturnType<typeof addItemUseCase>;

/**
 * Edits an item, or moves an AI suggestion into the note (`confirmed`) or out of the way (`rejected`; also how the
 * doctor removes an item). Returns the note as it is now.
 */
export const updateItemUseCase =
  (service: NotesService) =>
  async (actor: Actor, input: { noteId: number; key: string; data?: ItemData; state?: "suggested" | "confirmed" | "rejected" }): Promise<Note> => {
    await service.updateItem(actor, input.noteId, input.key, { data: input.data, state: input.state });
    return service.get(actor, input.noteId);
  };
export type UpdateItem = ReturnType<typeof updateItemUseCase>;
