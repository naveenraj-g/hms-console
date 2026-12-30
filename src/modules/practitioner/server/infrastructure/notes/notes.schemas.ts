import { z } from "zod";
import { NOTE_KINDS } from "../../../entities/note";

const Text = z.string();
const Lines = z.array(Text);

const SoapOut = z.object({
  subjective: z.object({ chief_complaint: Text, history_of_present_illness: Text, associated_symptoms: Lines }),
  objective: z.object({ observations: Lines }),
  assessment: z.object({ possible_conditions: Lines, clinical_reasoning: Text }),
  plan: z.object({ next_steps: Lines, when_to_seek_care: Text }),
  summary: Text,
});

export const NoteOut = z.object({
  note_id: z.number(),
  appointment_id: z.string().nullish(),
  patient_id: z.string(),
  status: z.enum(["waiting_for_ai", "ai_ready", "ai_failed", "in_review", "accepted"]),
  version_no: z.number(),
  latest_transcript_id: z.number().nullish(),
  draft: z.object({ soap: SoapOut, version: z.number() }),
  ai_soap: SoapOut.nullish(),
  items: z.array(
    z.object({
      key: z.string(),
      kind: z.enum(NOTE_KINDS),
      origin: z.enum(["ai", "doctor"]),
      review_state: z.enum(["suggested", "confirmed", "rejected"]),
      data: z.record(z.string(), z.string()),
      ai_data: z.record(z.string(), z.string()).nullish(),
      fhir_resource_id: z.string().nullish(),
    }),
  ),
});
export type NoteOutType = z.infer<typeof NoteOut>;
export type SoapOutType = z.infer<typeof SoapOut>;

export const DraftSavedOut = z.object({ draft: z.object({ version: z.number() }) });
export const TranscriptOut = z.object({ transcript_id: z.number() });
export const TranscriptFullOut = z.object({
  transcript_id: z.number(),
  source: z.enum(["in_person", "typed", "livekit", "upload"]),
  language: z.string().nullish(),
  turns: z.array(z.object({ speaker: z.string(), text: z.string() })).nullish(),
  raw_text: z.string().nullish(),
});
