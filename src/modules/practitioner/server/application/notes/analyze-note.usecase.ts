import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ValidationError } from "@/modules/shared/server/errors/app-error";
import type { Note } from "../../../entities/note";
import type { NotesService } from "../../domain/notes.service";

/**
 * Has the AI read a conversation: the one just heard or typed (stored first), or the newest stored one again. What it
 * finds arrives as suggestions beside the note; the doctor's own text is never changed. Returns the note as it is now.
 */
export const analyzeNoteUseCase =
  (service: NotesService) =>
  async (
    actor: Actor,
    input: { noteId: number; turns?: { speaker: string; text: string }[]; source: "in_person" | "typed"; language?: string; rawText?: string },
  ): Promise<Note> => {
    let transcriptId: number | null;
    if (input.turns) {
      transcriptId = await service.addTranscript(actor, input.noteId, { turns: input.turns, source: input.source, language: input.language, rawText: input.rawText });
    } else {
      transcriptId = (await service.get(actor, input.noteId)).latestTranscriptId;
    }
    if (transcriptId === null) throw new ValidationError("There is no conversation to read yet");
    await service.analyze(actor, input.noteId, transcriptId);
    return service.get(actor, input.noteId);
  };
export type AnalyzeNote = ReturnType<typeof analyzeNoteUseCase>;
