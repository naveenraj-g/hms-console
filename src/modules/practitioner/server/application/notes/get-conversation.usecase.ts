import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Conversation } from "../../../entities/note";
import type { NotesService } from "../../domain/notes.service";

/** The conversation behind an appointment's note (diarized and as heard), or null when there is no note or no conversation. */
export const getConversationUseCase =
  (service: NotesService) =>
  async (actor: Actor, appointmentId: string): Promise<Conversation | null> => {
    const note = await service.find(actor, appointmentId);
    return note ? service.conversation(actor, note.id) : null;
  };
export type GetConversation = ReturnType<typeof getConversationUseCase>;
