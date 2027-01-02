import "server-only";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { chartDayWindow } from "@/modules/shared/entities/stay-chart";
import { slotsOf, type MarChart, type MarRecord } from "@/modules/shared/entities/mar";
import { PAGE, searchPatientDispenses, searchStayAdministrations, searchStayRequests, type AdministrationNode, type DispenseNode } from "./mar.documents";
import { dispensesOf, orderOf, recordOf, slotInstant } from "./mar.mapping";

/**
 * Reading an inpatient stay's medication chart from the gateway: the doctor's stay medicines (MedicationRequest), what the nurses
 * recorded for each dose (MedicationAdministration) and what the pharmacy did about each medicine (MedicationDispense). Shared
 * because the nurse records on it and the doctor reads it; each uses their own token.
 */
const PAGES_MAX = 6;

/** The pharmacy's records of a patient (the chart says "handed over" only from these). */
export async function readPatientDispenses(gateway: GraphQLClient, actor: Actor, patientId: string): Promise<DispenseNode[]> {
  const all: DispenseNode[] = [];
  for (let page = 0; page < PAGES_MAX; page++) {
    const found = (await gateway.execute(searchPatientDispenses(patientId, page * PAGE), actor)).searchFhirMedicationDispenses.medicationDispenses;
    all.push(...found);
    if (found.length < PAGE) break;
  }
  return all;
}

/** The medication chart of one chart day for a stay. `stay.locked` is true when the stay is over. */
export async function readMarChart(gateway: GraphQLClient, actor: Actor, stay: { id: string; status: string; patientId: string }, day: string): Promise<MarChart> {
  const requests = [];
  for (let page = 0; page < PAGES_MAX; page++) {
    const found = (await gateway.execute(searchStayRequests(stay.id, page * PAGE), actor)).searchFhirMedicationRequests.medicationRequests;
    requests.push(...found);
    if (found.length < PAGE) break;
  }
  const administrations: AdministrationNode[] = [];
  for (let page = 0; page < PAGES_MAX; page++) {
    const found = (await gateway.execute(searchStayAdministrations(stay.id, page * PAGE), actor)).searchFhirMedicationAdministrations.medicationAdministrations;
    administrations.push(...found);
    if (found.length < PAGE) break;
  }

  // What the pharmacy did about each medicine (read with the caller's own token; without `medication_dispense:read` the chart cannot say).
  const dispenseNodes = await readPatientDispenses(gateway, actor, stay.patientId);

  const everyRecord = administrations.map(recordOf).filter((record): record is MarRecord => record !== null);

  // The records of this chart day: a scheduled dose belongs to the day of its due time, any other to the day it was given.
  const window = { from: Date.parse(chartDayWindow(day).from), to: Date.parse(chartDayWindow(day).to) };
  const records = everyRecord.filter((record) => {
    const at = Date.parse(record.slot !== "" ? slotInstant(record.slot) : record.at);
    return at >= window.from && at < window.to;
  });

  // The newest dose given of each medicine, whatever the day.
  const last: Record<string, MarRecord> = {};
  for (const record of everyRecord) {
    if (record.outcome !== "given") continue;
    const seen = last[record.requestId];
    if (!seen || record.at > seen.at) last[record.requestId] = record;
  }

  const orders = requests
    .map(orderOf)
    .filter((order) => order.name !== "")
    .map((order) => ({ order, slots: slotsOf(order, day) }))
    // A stopped or finished medicine stays on the chart only for a day it has a record in.
    .filter(({ order }) => order.status === "active" || records.some((record) => record.requestId === order.id));
  return { stayId: stay.id, day, now: Date.now(), locked: stay.status !== "in-progress", orders, records, dispenses: dispensesOf(dispenseNodes), last };
}
