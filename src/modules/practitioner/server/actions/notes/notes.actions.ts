"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { AcceptSchema, AddItemSchema, AnalyzeSchema, SaveDraftSchema, StartNoteSchema, UpdateItemSchema } from "../../../entities/note";
import {
  acceptNoteController,
  addItemController,
  analyzeNoteController,
  saveDraftController,
  startNoteController,
  updateItemController,
} from "../../interface-adapters/notes";

export const startNoteAction = permissionAction("consultation_note:create")
  .metadata({ name: "practitioner.note.start" })
  .inputSchema(StartNoteSchema)
  .action(async ({ parsedInput }) => startNoteController(parsedInput));

/** Autosave of the SOAP draft. Returns the draft's new version (a stale one is CONFLICT). */
export const saveDraftAction = permissionAction("consultation_note:update")
  .metadata({ name: "practitioner.note.saveDraft" })
  .inputSchema(SaveDraftSchema)
  .action(async ({ parsedInput }) => saveDraftController(parsedInput));

export const addItemAction = permissionAction("consultation_note:update")
  .metadata({ name: "practitioner.note.addItem" })
  .inputSchema(AddItemSchema)
  .action(async ({ parsedInput }) => addItemController(parsedInput));

export const updateItemAction = permissionAction("consultation_note:update")
  .metadata({ name: "practitioner.note.updateItem" })
  .inputSchema(UpdateItemSchema)
  .action(async ({ parsedInput }) => updateItemController(parsedInput));

export const analyzeNoteAction = permissionAction("consultation_note:update")
  .metadata({ name: "practitioner.note.analyze" })
  .inputSchema(AnalyzeSchema)
  .action(async ({ parsedInput }) => analyzeNoteController(parsedInput));

export const acceptNoteAction = permissionAction("consultation_note:accept")
  .metadata({ name: "practitioner.note.accept" })
  .inputSchema(AcceptSchema)
  .action(async ({ parsedInput }) => acceptNoteController(parsedInput));
