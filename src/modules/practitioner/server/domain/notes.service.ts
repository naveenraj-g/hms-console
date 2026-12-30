import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Conversation, ItemData, Note, NoteKind, Soap } from "../../entities/note";

/** The doctor's consultation note, kept by the HMS server (draft, AI suggestions, accepted versions). */
export interface NotesService {
  /** The note of an appointment, or null when it has not been started. */
  find(actor: Actor, appointmentId: string): Promise<Note | null>;
  /** The note of an inpatient stay, or null when it has not been started. */
  findForStay(actor: Actor, stayId: string): Promise<Note | null>;
  get(actor: Actor, noteId: number): Promise<Note>;
  /** Without `appointmentId` the note belongs to the inpatient stay given as `encounterId`. */
  start(actor: Actor, input: { appointmentId?: string; patientId: string; withAi: boolean; encounterId?: string }): Promise<Note>;
  /** Returns the draft's new version; a stale `expectedVersion` is a CONFLICT. */
  saveDraft(actor: Actor, noteId: number, soap: Soap, expectedVersion: number): Promise<number>;
  addItem(actor: Actor, noteId: number, input: { key: string; kind: NoteKind; data: ItemData }): Promise<void>;
  updateItem(actor: Actor, noteId: number, key: string, change: { data?: ItemData; state?: "suggested" | "confirmed" | "rejected" }): Promise<void>;
  /** Stores the conversation; returns its id. */
  addTranscript(actor: Actor, noteId: number, input: { turns: { speaker: string; text: string }[]; source: "in_person" | "typed"; language?: string; rawText?: string }): Promise<number>;
  /** The newest stored conversation of a note, or null when there is none. */
  conversation(actor: Actor, noteId: number): Promise<Conversation | null>;
  /** Asks the AI to read a stored conversation; its answer arrives as suggestions on the note. */
  analyze(actor: Actor, noteId: number, transcriptId: number): Promise<void>;
  accept(actor: Actor, noteId: number, input: { idempotencyKey: string; changeReason?: string }): Promise<void>;
}
