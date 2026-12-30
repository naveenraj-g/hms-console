import type { Note, Soap } from "../../../entities/note";
import type { NoteOutType, SoapOutType } from "./notes.schemas";

export const soapFromServer = (soap: SoapOutType): Soap => ({
  subjective: { chiefComplaint: soap.subjective.chief_complaint, history: soap.subjective.history_of_present_illness, symptoms: soap.subjective.associated_symptoms },
  findings: soap.objective.observations,
  assessment: { possibleConditions: soap.assessment.possible_conditions, reasoning: soap.assessment.clinical_reasoning },
  plan: { nextSteps: soap.plan.next_steps, whenToSeekCare: soap.plan.when_to_seek_care },
  summary: soap.summary,
});

export const soapToServer = (soap: Soap): SoapOutType => ({
  subjective: { chief_complaint: soap.subjective.chiefComplaint, history_of_present_illness: soap.subjective.history, associated_symptoms: soap.subjective.symptoms },
  objective: { observations: soap.findings },
  assessment: { possible_conditions: soap.assessment.possibleConditions, clinical_reasoning: soap.assessment.reasoning },
  plan: { next_steps: soap.plan.nextSteps, when_to_seek_care: soap.plan.whenToSeekCare },
  summary: soap.summary,
});

export const noteFromServer = (note: NoteOutType): Note => ({
  id: note.note_id,
  appointmentId: note.appointment_id ?? null,
  patientId: note.patient_id,
  status: note.status,
  version: note.version_no,
  latestTranscriptId: note.latest_transcript_id ?? null,
  draft: { soap: soapFromServer(note.draft.soap), version: note.draft.version },
  aiSoap: note.ai_soap ? soapFromServer(note.ai_soap) : null,
  items: note.items.map((item) => ({
    key: item.key,
    kind: item.kind,
    origin: item.origin,
    state: item.review_state,
    data: item.data,
    aiData: item.ai_data ?? null,
    inRecord: Boolean(item.fhir_resource_id),
  })),
});
