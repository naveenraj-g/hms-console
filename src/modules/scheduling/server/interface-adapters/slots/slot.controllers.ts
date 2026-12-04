import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { Slot, TSlotForm, TSlotUpdate } from "../../../entities/slot";
import { scheduling } from "../../di";
import { slotLabel } from "./slot.presenter";

/** Entry point for the create action: validated form in, `{ id, label }` out. */
export async function createSlotController(form: TSlotForm): Promise<{ id: string; label: string }> {
  const created = await scheduling("CreateSlot")(await getActor(), form);
  return { id: created.id, label: slotLabel(created) };
}

/** Entry point for the update action: the edited form (with the id) in, `{ id, label }` out. */
export async function updateSlotController({ id, ...form }: TSlotUpdate): Promise<{ id: string; label: string }> {
  const updated = await scheduling("UpdateSlot")(await getActor(), id, form);
  return { id: updated.id, label: slotLabel(updated) };
}

/** Entry point for the delete action. */
export async function deleteSlotController(id: string): Promise<{ id: string }> {
  await scheduling("DeleteSlot")(await getActor(), id);
  return { id };
}

/** Entry point for the edit page: one slot, in the shape the form edits. */
export async function getSlotController(id: string): Promise<Slot> {
  return scheduling("GetSlot")(await getActor(), id);
}

/** Entry point for the "create from FHIR JSON" action: the pasted text in, `{ id }` out. */
export async function createSlotFromJsonController(json: string): Promise<{ id: string }> {
  const created = await scheduling("CreateSlotFromJson")(await getActor(), json);
  return { id: created.id };
}
