import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { z } from "zod";
import type { AcceptSchema, AddItemSchema, AnalyzeSchema, SaveDraftSchema, StartNoteSchema, UpdateItemSchema } from "../../../entities/note";
import { practitioner } from "../../di";

export async function getNoteController(appointmentId: string) {
  return practitioner("GetNote")(await getActor(), appointmentId);
}

export async function getStayNoteController(stayId: string) {
  return practitioner("GetStayNote")(await getActor(), stayId);
}

/** The stored conversation behind the appointment's note: diarized turns and the text as heard. */
export async function getConversationController(appointmentId: string) {
  return practitioner("GetConversation")(await getActor(), appointmentId);
}

export async function startNoteController(input: z.infer<typeof StartNoteSchema>) {
  return practitioner("StartNote")(await getActor(), input);
}

export async function saveDraftController(input: z.infer<typeof SaveDraftSchema>) {
  return practitioner("SaveDraft")(await getActor(), input);
}

export async function addItemController(input: z.infer<typeof AddItemSchema>) {
  return practitioner("AddItem")(await getActor(), input);
}

export async function updateItemController(input: z.infer<typeof UpdateItemSchema>) {
  return practitioner("UpdateItem")(await getActor(), input);
}

export async function analyzeNoteController(input: z.infer<typeof AnalyzeSchema>) {
  return practitioner("AnalyzeNote")(await getActor(), input);
}

export async function acceptNoteController(input: z.infer<typeof AcceptSchema>) {
  return practitioner("AcceptNote")(await getActor(), input);
}
