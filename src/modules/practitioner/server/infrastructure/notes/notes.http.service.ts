import "server-only";

import type { Actor } from "@/modules/shared/entities/auth/actor";
import { AppError, InternalError } from "@/modules/shared/server/errors/app-error";
import { hmsErrorAdapter } from "@/modules/shared/server/errors/adapters";
import { upstreamFetch } from "@/modules/shared/server/http";
import type { z } from "zod";
import type { Conversation, ItemData, Note, NoteKind, Soap } from "../../../entities/note";
import type { NotesService } from "../../domain/notes.service";
import { noteFromServer, soapToServer } from "./notes.mapper";
import { DraftSavedOut, NoteOut, TranscriptFullOut, TranscriptOut } from "./notes.schemas";

/** The AI reads a whole conversation and writes a note: slower than any other call here. */
const AI_TIMEOUT_MS = 200_000;
/** Accept writes several records to the patient record, one after the other. */
const ACCEPT_TIMEOUT_MS = 240_000;

/** Talks to the HMS server (`HMS_API_URL`) with the doctor's own token, so it applies its own permissions. */
export class NotesHttpService implements NotesService {
  private url(path: string): string {
    const base = process.env.HMS_API_URL;
    if (!base) throw new InternalError("HMS_API_URL is not configured");
    return `${base.replace(/\/$/, "")}/consultation-notes${path}`;
  }

  private call<S extends z.ZodType | undefined>(actor: Actor, operation: string, path: string, options: { method?: "GET" | "POST" | "PUT" | "PATCH"; json?: unknown; schema?: S; timeoutMs?: number } = {}) {
    return upstreamFetch({
      service: "hms",
      operation,
      url: this.url(path),
      token: actor.token,
      headers: { "x-request-id": actor.requestId },
      errors: hmsErrorAdapter(),
      method: options.method,
      json: options.json,
      schema: options.schema,
      timeoutMs: options.timeoutMs,
    });
  }

  async find(actor: Actor, appointmentId: string): Promise<Note | null> {
    try {
      const note = await this.call(actor, "note.findByAppointment", `/by-appointment/${encodeURIComponent(appointmentId)}`, { schema: NoteOut });
      return noteFromServer(note);
    } catch (error) {
      // The HMS server answers 404 for a note that was never started (or is another doctor's): there is none to show.
      if (error instanceof AppError && error.code === "NOT_FOUND") return null;
      throw error;
    }
  }

  async findForStay(actor: Actor, stayId: string): Promise<Note | null> {
    try {
      return noteFromServer(await this.call(actor, "note.findByStay", `/by-stay/${encodeURIComponent(stayId)}`, { schema: NoteOut }));
    } catch (error) {
      if (error instanceof AppError && error.code === "NOT_FOUND") return null;
      throw error;
    }
  }

  async get(actor: Actor, noteId: number): Promise<Note> {
    return noteFromServer(await this.call(actor, "note.get", `/${noteId}`, { schema: NoteOut }));
  }

  async start(actor: Actor, input: { appointmentId?: string; patientId: string; withAi: boolean; encounterId?: string }): Promise<Note> {
    const json = { appointment_id: input.appointmentId, patient_id: input.patientId, with_ai: input.withAi, encounter_id: input.encounterId };
    return noteFromServer(await this.call(actor, "note.start", "", { method: "POST", json, schema: NoteOut }));
  }

  async saveDraft(actor: Actor, noteId: number, soap: Soap, expectedVersion: number): Promise<number> {
    const saved = await this.call(actor, "note.saveDraft", `/${noteId}/draft`, { method: "PUT", json: { soap: soapToServer(soap), expected_version: expectedVersion }, schema: DraftSavedOut });
    return saved.draft.version;
  }

  async addItem(actor: Actor, noteId: number, input: { key: string; kind: NoteKind; data: ItemData }): Promise<void> {
    await this.call(actor, "note.addItem", `/${noteId}/items`, { method: "POST", json: input });
  }

  async updateItem(actor: Actor, noteId: number, key: string, change: { data?: ItemData; state?: "suggested" | "confirmed" | "rejected" }): Promise<void> {
    await this.call(actor, "note.updateItem", `/${noteId}/items/${key}`, { method: "PATCH", json: { data: change.data, review_state: change.state } });
  }

  async addTranscript(actor: Actor, noteId: number, input: { turns: { speaker: string; text: string }[]; source: "in_person" | "typed"; language?: string; rawText?: string }): Promise<number> {
    const stored = await this.call(actor, "note.addTranscript", `/${noteId}/transcripts`, { method: "POST", json: { turns: input.turns, source: input.source, language: input.language, raw_text: input.rawText }, schema: TranscriptOut });
    return stored.transcript_id;
  }

  async conversation(actor: Actor, noteId: number): Promise<Conversation | null> {
    const { latestTranscriptId } = await this.get(actor, noteId);
    if (latestTranscriptId === null) return null;
    const stored = await this.call(actor, "note.getTranscript", `/${noteId}/transcripts/${latestTranscriptId}`, { schema: TranscriptFullOut });
    return { source: stored.source, language: stored.language ?? null, turns: stored.turns ?? [], rawText: stored.raw_text ?? null };
  }

  async analyze(actor: Actor, noteId: number, transcriptId: number): Promise<void> {
    await this.call(actor, "note.analyze", `/${noteId}/analyze`, { method: "POST", json: { transcript_id: transcriptId }, timeoutMs: AI_TIMEOUT_MS });
  }

  async accept(actor: Actor, noteId: number, input: { idempotencyKey: string; changeReason?: string }): Promise<void> {
    await this.call(actor, "note.accept", `/${noteId}/accept`, { method: "POST", json: { idempotency_key: input.idempotencyKey, change_reason: input.changeReason || undefined }, timeoutMs: ACCEPT_TIMEOUT_MS });
  }
}
