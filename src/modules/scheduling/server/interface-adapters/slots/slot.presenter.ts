import type { Slot, SlotRow } from "../../../entities/slot";

/** A short name for messages: when and in which schedule. */
export const slotLabel = (slot: Pick<Slot, "start" | "schedule" | "id">) =>
  [slot.start, slot.schedule.display || slot.schedule.reference].filter(Boolean).join(", ") || slot.id;

/** A Slot as a table row: plain strings the UI can render directly. */
export function toSlotRow(slot: Slot): SlotRow {
  return {
    id: slot.id,
    schedule: slot.schedule.display || slot.schedule.reference,
    start: slot.start,
    end: slot.end,
    appointmentType: slot.appointmentType.coding[0]?.display || slot.appointmentType.coding[0]?.code || slot.appointmentType.text,
    status: slot.status,
    lastUpdated: slot.lastUpdated ?? "",
  };
}
