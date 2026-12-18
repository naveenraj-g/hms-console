import type { z } from "zod";
import type { ActionError } from "@/modules/shared/entities/errors";
import type { AcceptSchema, AddItemSchema, AnalyzeSchema, Note, SaveDraftSchema, StartNoteSchema, UpdateItemSchema } from "../../entities/note";

/** What a server action answers (next-safe-action): `data` on success, else `serverError` or `validationErrors`. */
export type ActionResult<T> = { data?: T; serverError?: ActionError; validationErrors?: unknown } | undefined;

/** The server actions the consultation screen calls, passed in from the page so client files never import server code. */
export interface ConsultationActions {
  start: (input: z.input<typeof StartNoteSchema>) => Promise<ActionResult<Note>>;
  saveDraft: (input: z.input<typeof SaveDraftSchema>) => Promise<ActionResult<number>>;
  addItem: (input: z.input<typeof AddItemSchema>) => Promise<ActionResult<Note>>;
  updateItem: (input: z.input<typeof UpdateItemSchema>) => Promise<ActionResult<Note>>;
  analyze: (input: z.input<typeof AnalyzeSchema>) => Promise<ActionResult<Note>>;
  accept: (input: z.input<typeof AcceptSchema>) => Promise<ActionResult<Note>>;
}
