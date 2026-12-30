import { z } from "zod";

/** What the doctor writes and what the AI suggests, as the HMS server holds it. Plain text for now (no codes). */

export const NOTE_KINDS = ["condition", "observation", "medication_request", "service_request"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];

export const SoapSchema = z.object({
  subjective: z.object({
    chiefComplaint: z.string().max(5000),
    history: z.string().max(5000),
    symptoms: z.array(z.string().min(1).max(1000)).max(50),
  }),
  findings: z.array(z.string().min(1).max(1000)).max(50),
  assessment: z.object({
    possibleConditions: z.array(z.string().min(1).max(1000)).max(50),
    reasoning: z.string().max(5000),
  }),
  plan: z.object({
    nextSteps: z.array(z.string().min(1).max(1000)).max(50),
    whenToSeekCare: z.string().max(5000),
  }),
  summary: z.string().max(5000),
});
export type Soap = z.infer<typeof SoapSchema>;

export const emptySoap = (): Soap => ({
  subjective: { chiefComplaint: "", history: "", symptoms: [] },
  findings: [],
  assessment: { possibleConditions: [], reasoning: "" },
  plan: { nextSteps: [], whenToSeekCare: "" },
  summary: "",
});

/** True when the SOAP has nothing written. */
export const soapIsEmpty = (soap: Soap): boolean => JSON.stringify(soap) === JSON.stringify(emptySoap());

export type ItemState = "suggested" | "confirmed" | "rejected";

/** The text fields of one item. `display` is the main text; the others depend on the kind. */
export type ItemData = Record<string, string>;

export interface NoteItem {
  key: string;
  kind: NoteKind;
  origin: "ai" | "doctor";
  state: ItemState;
  data: ItemData;
  /** What the AI first said (never changes), for items that came from it. */
  aiData: ItemData | null;
  /** Set once the item is part of the patient record. */
  inRecord: boolean;
}

export type NoteStatus = "waiting_for_ai" | "ai_ready" | "ai_failed" | "in_review" | "accepted";

export interface Note {
  id: number;
  /** The appointment of an outpatient visit; null for the note of an inpatient stay. */
  appointmentId: string | null;
  patientId: string;
  status: NoteStatus;
  /** The newest accepted version; 0 = never accepted. */
  version: number;
  latestTranscriptId: number | null;
  draft: { soap: Soap; version: number };
  /** The newest SOAP the AI proposed (shown beside the note, never applied to it). */
  aiSoap: Soap | null;
  items: NoteItem[];
}

/** The text fields each kind can have, in the order the form shows them. `display` is always first. */
export const ITEM_FIELDS: Record<NoteKind, readonly string[]> = {
  condition: ["display", "severity", "onset", "note"],
  observation: ["display", "value", "unit", "note"],
  // `dosage` is not a text field: the form draws the dosage as numbers and codes there (MedicineFields).
  medication_request: ["display", "dosage", "priority", "course_of_therapy", "reason", "patient_instruction", "note"],
  service_request: ["display", "category", "priority", "reason", "patient_instruction", "note"],
};

// -- What the browser sends to the actions -------------------------------------------

/** An outpatient visit gives its `appointmentId`; an inpatient stay gives its `stayId` (the inpatient Encounter). Exactly one of them. */
export const StartNoteSchema = z
  .object({
    appointmentId: z.string().min(1).max(64).optional(),
    stayId: z.string().min(1).max(64).optional(),
    patientId: z.string().min(1).max(64),
    withAi: z.boolean(),
  })
  .refine((value) => (value.appointmentId === undefined) !== (value.stayId === undefined), { message: "validation.required" });

export const SaveDraftSchema = z.object({ noteId: z.number().int().positive(), soap: SoapSchema, expectedVersion: z.number().int().min(0) });

export const ItemDataSchema = z.record(z.string(), z.string().max(5000));

export const AddItemSchema = z.object({
  noteId: z.number().int().positive(),
  kind: z.enum(NOTE_KINDS),
  data: ItemDataSchema,
  /** The browser's own id, so a retried request cannot add the item twice. */
  key: z.string().uuid(),
});

export const UpdateItemSchema = z.object({
  noteId: z.number().int().positive(),
  key: z.string().uuid(),
  data: ItemDataSchema.optional(),
  state: z.enum(["suggested", "confirmed", "rejected"]).optional(),
});

export const TranscriptTurnSchema = z.object({ speaker: z.string().min(1).max(32), text: z.string().min(1).max(5000) });

export const AnalyzeSchema = z.object({
  noteId: z.number().int().positive(),
  /** The conversation to read; stored first. Omit to read the newest stored one again. */
  turns: z.array(TranscriptTurnSchema).min(1).max(5000).optional(),
  source: z.enum(["in_person", "typed"]).default("in_person"),
  language: z.string().max(16).optional(),
  /** What the microphone heard before speakers were told apart; stored next to the diarized turns. */
  rawText: z.string().max(200_000).optional(),
});

export const AcceptSchema = z.object({
  noteId: z.number().int().positive(),
  /** One key per click of Accept, so a retry after a network failure is safe. */
  idempotencyKey: z.string().min(8).max(64),
  changeReason: z.string().max(1000).optional(),
});

/** A stored spoken or typed conversation: who said what (diarized), and what the microphone heard before that. */
export type Conversation = {
  source: "in_person" | "typed" | "livekit" | "upload";
  language: string | null;
  turns: { speaker: string; text: string }[];
  /** Empty for a typed conversation. */
  rawText: string | null;
};
