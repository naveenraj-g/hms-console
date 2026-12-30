import "server-only";

import type { Admission, Occupancy, StayKind, StayPlace } from "@/modules/shared/entities/admission";
import { BED_STATUS_CODES, STAY_KINDS, occupancyOf } from "@/modules/shared/entities/admission";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ageInYears } from "@/modules/shared/entities/datetime";
import { ConflictError, NotFoundError, ValidationError } from "@/modules/shared/server/errors";
import { asList, asRecord, asText, humanName, keyOf, patientIdentifier, toFhirJson, type Raw } from "@/modules/shared/server/fhir/fhir-json";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import {
  createStayEncounter,
  getStayEncounter,
  getStayLocation,
  searchStayEncounters,
  searchStayLocations,
  updateStayEncounter,
  updateStayLocation,
  type StayEncounterNode,
  type StayLocationNode,
} from "./inpatient.documents";

/**
 * The inpatient stay in FHIR, in one place so the doctor's request and the coordinator's screens write the same record.
 * One Encounter (class IMP): `planned` when asked for, `in-progress` when the patient is in the bed, `finished` at
 * discharge, `cancelled` when it will not happen. `partOf` is the visit's outpatient Encounter, `location` is the ward,
 * room or bed (with a status and period), and `statusHistory` keeps when each status began (the first entry is the date it
 * was asked for). The bed's own Location carries its occupancy in `operationalStatus` (v2-0116). Written through the
 * gateway with the caller's token, so the caller's FHIR permissions decide.
 */

const ACT_CODE = "http://terminology.hl7.org/CodeSystem/v3-ActCode";
const PHYSICAL_TYPE = "http://terminology.hl7.org/CodeSystem/location-physical-type";
const BED_STATUS_SYSTEM = "http://terminology.hl7.org/CodeSystem/v2-0116";
/** Locations are read this many at a time; a clinic has a few dozen. */
const LOCATION_PAGE = 100;
const LOCATION_PAGES_MAX = 10;

const instant = (date: Date = new Date()) => date.toISOString().replace(/\.\d{3}Z$/, "Z");
const idFrom = (reference: string | null | undefined, type: string): string => (reference?.startsWith(`${type}/`) ? reference.slice(type.length + 1) : "");

// ───────────────────────── places (ward, room, bed) ─────────────────────────

function kindOf(node: StayLocationNode): StayKind | null {
  const coding = node.physicalType?.coding?.find((item) => item.system === PHYSICAL_TYPE) ?? node.physicalType?.coding?.[0];
  const code = coding?.code ?? "";
  return (STAY_KINDS as readonly string[]).includes(code) ? (code as StayKind) : null;
}

/** The places a location is inside, from the top down to its parent; the clinic's site (the root) is left out. */
function pathOf(node: StayLocationNode, byId: Map<string, StayLocationNode>): { id: string; name: string }[] {
  const path: { id: string; name: string }[] = [];
  const seen = new Set<string>([node.id]);
  let parent = byId.get(idFrom(node.partOf?.reference, "Location"));
  while (parent && !seen.has(parent.id)) {
    seen.add(parent.id);
    const code = parent.physicalType?.coding?.[0]?.code;
    if (code !== "si") path.unshift({ id: parent.id, name: parent.name ?? parent.id });
    parent = byId.get(idFrom(parent.partOf?.reference, "Location"));
  }
  return path;
}

function toPlace(node: StayLocationNode, byId: Map<string, StayLocationNode>): StayPlace | null {
  const kind = kindOf(node);
  if (!kind || node.status === "inactive") return null;
  // A bed, and a whole room (a private room goes to one patient), carry a status; a ward is only as free as its beds.
  const statusCode = kind !== "wa" ? (node.operationalStatus?.code ?? "") : "";
  const occupancy: Occupancy = kind !== "wa" ? occupancyOf(statusCode) : "free";
  return { id: node.id, name: node.name ?? node.id, kind, parent: byId.get(idFrom(node.partOf?.reference, "Location"))?.name ?? "", path: pathOf(node, byId), statusCode, occupancy };
}

/** Every active ward, room and bed of the clinic, by name (the places a patient can be put). */
export async function readStayPlaces(gateway: GraphQLClient, actor: Actor, options: { roomBeds?: boolean } = {}): Promise<StayPlace[]> {
  const nodes: StayLocationNode[] = [];
  for (let page = 0; page < LOCATION_PAGES_MAX; page++) {
    const result = (await gateway.execute(searchStayLocations(page * LOCATION_PAGE, LOCATION_PAGE), actor)).searchFhirLocations;
    nodes.push(...result.locations);
    if (result.locations.length < LOCATION_PAGE || nodes.length >= (result.total ?? 0)) break;
  }
  const byId = new Map(nodes.map((node) => [node.id, node]));
  // A bed inside a room is not offered: the room is given to the patient whole (the bed board asks for them, to list them).
  return nodes.flatMap((node) => {
    if (!options.roomBeds && kindOf(node) === "bd" && byId.get(idFrom(node.partOf?.reference, "Location")) && kindOf(byId.get(idFrom(node.partOf?.reference, "Location"))!) === "ro") return [];
    return toPlace(node, byId) ?? [];
  });
}

/**
 * The place a patient is to be put in, checked: it exists, is a ward, room or bed, is active, and a bed is free.
 * Errors are field errors on `placeId` (translation keys).
 */
export async function requireFreePlace(gateway: GraphQLClient, actor: Actor, placeId: string): Promise<StayPlace> {
  const node = (await gateway.execute(getStayLocation(placeId), actor)).getFhirLocation;
  const place = node ? toPlace(node, new Map()) : null;
  if (!place) throw new ValidationError("This place cannot be used for a stay", { placeId: ["validation.placeNotFound"] });
  if (place.occupancy !== "free") throw new ValidationError("This bed is not free", { placeId: ["validation.placeOccupied"] });
  return place;
}

/** A ward, room or bed by id (null when it is none of them or is not active). */
export async function readStayPlace(gateway: GraphQLClient, actor: Actor, placeId: string): Promise<StayPlace | null> {
  const node = (await gateway.execute(getStayLocation(placeId), actor)).getFhirLocation;
  return node ? toPlace(node, new Map()) : null;
}

/** Gives a bed or a room back (free) when it is held by a stay that did not happen or moved elsewhere. A ward has no status. */
async function releasePlace(gateway: GraphQLClient, actor: Actor, placeId: string): Promise<void> {
  const place = await readStayPlace(gateway, actor, placeId);
  if (place && place.kind !== "wa" && place.occupancy === "occupied") await setBedStatus(gateway, actor, place.id, BED_STATUS_CODES.free);
}

/** Sets a bed's status (v2-0116 code); a ward or a room has none. */
export async function setBedStatus(gateway: GraphQLClient, actor: Actor, placeId: string, code: string): Promise<void> {
  const node = (await gateway.execute(getStayLocation(placeId), actor)).getFhirLocation;
  if (!node) throw new NotFoundError("This bed was not found");
  if (kindOf(node) === "wa" || kindOf(node) === null) throw new ValidationError("Only a bed or a room has a status", { placeId: ["validation.placeNotFound"] });
  await gateway.execute(updateStayLocation(placeId, { operationalStatus: { system: BED_STATUS_SYSTEM, code } }), actor);
}

// ───────────────────────── the Encounter ─────────────────────────

interface NewStay {
  patientId: string;
  /** The visit's outpatient Encounter this stay follows from. */
  outpatientEncounterId?: string;
  /** The doctor who asked for it, when one did (the name is written on the Encounter so lists need not read the doctor). */
  practitionerId?: string;
  practitionerName?: string;
  place: { id: string; name: string };
  /** `planned`: will come later. `in-progress`: admitted now. */
  status: "planned" | "in-progress";
  plannedStart?: string;
  plannedEnd?: string;
  reason?: string;
}

/** The inpatient Encounter as FHIR JSON. Empty values are left out (a FHIR server refuses empty strings). */
export function stayEncounter(input: NewStay, now: string): Record<string, unknown> {
  const planned = input.status === "planned";
  const period = planned ? stripEmpty({ start: input.plannedStart, end: input.plannedEnd }) : { start: now };
  return {
    resourceType: "Encounter",
    status: input.status,
    class: { system: ACT_CODE, code: "IMP", display: "inpatient encounter" },
    subject: { reference: `Patient/${input.patientId}` },
    ...(input.outpatientEncounterId ? { partOf: { reference: `Encounter/${input.outpatientEncounterId}` } } : {}),
    ...(input.practitionerId ? { participant: [{ individual: { reference: `Practitioner/${input.practitionerId}`, ...(input.practitionerName ? { display: input.practitionerName } : {}) } }] } : {}),
    ...(Object.keys(period).length > 0 ? { period } : {}),
    ...(input.reason ? { reasonCode: [{ text: input.reason }] } : {}),
    location: [{ location: { reference: `Location/${input.place.id}`, display: input.place.name }, status: planned ? "planned" : "active", ...(planned ? {} : { period: { start: now } }) }],
    statusHistory: [{ status: input.status, period: { start: now } }],
  };
}

function stripEmpty(value: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item)) as Record<string, string>;
}

/** A patient who is in the hospital is in a bed or a room; a ward alone says nothing about which bed is taken. */
function requireOccupiable(place: StayPlace): void {
  if (place.kind === "wa") throw new ValidationError("Choose a bed in the ward, or a room", { placeId: ["validation.placeNeedsBed"] });
}

/**
 * Writes the Encounter and holds the bed or room (occupied) from the moment it is asked for, so nobody else is given it; a
 * ward holds nothing (its beds are chosen when the patient comes). Returns the new Encounter's id.
 */
export async function createStay(gateway: GraphQLClient, actor: Actor, input: Omit<NewStay, "place"> & { place: StayPlace }): Promise<string> {
  const now = instant();
  if (input.status === "in-progress") requireOccupiable(input.place);
  // Hold the place first: if that is refused (no permission, server down) nothing has been written. If the Encounter then
  // fails, the place is given back.
  const holds = input.place.kind !== "wa";
  if (holds) await setBedStatus(gateway, actor, input.place.id, BED_STATUS_CODES.occupied);
  try {
    const created = await gateway.execute(createStayEncounter(stayEncounter({ ...input, place: { id: input.place.id, name: input.place.name } }, now)), actor, { timeoutMs: 60_000 });
    return created.createFhirEncounter.id;
  } catch (error) {
    if (holds) await setBedStatus(gateway, actor, input.place.id, BED_STATUS_CODES.free).catch(() => undefined);
    throw error;
  }
}

/** The status history as plain objects, with the open entry closed at `now` and the new status opened. */
function advanceHistory(node: StayEncounterNode, status: string, now: string, closed = false) {
  const history = (node.statusHistory ?? []).map((entry) => ({ status: entry.status, period: stripEmpty({ start: entry.period?.start ?? undefined, end: entry.period?.end ?? undefined }) }));
  const last = history.at(-1);
  if (last && !last.period.end) last.period = { ...last.period, end: now };
  return [...history, { status, period: closed ? { start: now, end: now } : { start: now } }];
}

async function readStay(gateway: GraphQLClient, actor: Actor, id: string): Promise<StayEncounterNode> {
  const node = (await gateway.execute(getStayEncounter(id), actor)).getFhirEncounter;
  if (!node) throw new NotFoundError("This admission was not found");
  return node;
}

/** Where the stay is now: the place that is active (or planned), else the last one it was in (a patient who moved has several). */
const placeOf = (node: StayEncounterNode): { id: string; name: string } | null => {
  const entries = node.location ?? [];
  const current = [...entries].reverse().find((entry) => entry.status === "active" || entry.status === "planned") ?? entries.at(-1);
  const reference = current?.location;
  const id = idFrom(reference?.reference, "Location");
  return id ? { id, name: reference?.display ?? id } : null;
};

/** The patient has come: planned becomes in progress, in the planned place or in `placeId`, and the bed or room is occupied. */
export async function startStay(gateway: GraphQLClient, actor: Actor, id: string, placeId: string): Promise<void> {
  const node = await readStay(gateway, actor, id);
  if (node.status !== "planned") throw new ConflictError("Only a planned admission can be started");
  const target = placeId || placeOf(node)?.id || "";
  if (!target) throw new ValidationError("Choose a ward, room or bed", { placeId: ["validation.required"] });
  const planned = placeOf(node)?.id ?? "";
  // The planned place is already held by this very stay; any other place has to be free.
  const place = target === planned ? await readStayPlace(gateway, actor, target) : await requireFreePlace(gateway, actor, target);
  if (!place) throw new ValidationError("This place cannot be used for a stay", { placeId: ["validation.placeNotFound"] });
  requireOccupiable(place);
  const now = instant();
  await gateway.execute(
    updateStayEncounter(id, {
      status: "in-progress",
      period: { start: now, end: null },
      location: [{ location: { reference: `Location/${place.id}`, display: place.name }, status: "active", period: { start: now } }],
      statusHistory: advanceHistory(node, "in-progress", now),
    }),
    actor,
    { timeoutMs: 60_000 },
  );
  await setBedStatus(gateway, actor, place.id, BED_STATUS_CODES.occupied);
  if (planned && planned !== place.id) await releasePlace(gateway, actor, planned);
}

/**
 * The patient moves to another place: the Encounter's location list keeps the old place (completed, with its end) and adds
 * the new one (active); the old bed or room is freed and the new one occupied. A ward alone is not a place to be in.
 */
export async function transferStay(gateway: GraphQLClient, actor: Actor, id: string, placeId: string): Promise<void> {
  const node = await readStay(gateway, actor, id);
  if (node.status !== "in-progress") throw new ConflictError("Only a patient who is in the hospital can be moved");
  const current = placeOf(node);
  if (current?.id === placeId) throw new ValidationError("The patient is already there", { placeId: ["validation.placeOccupied"] });
  const place = await requireFreePlace(gateway, actor, placeId);
  requireOccupiable(place);
  const now = instant();
  await gateway.execute(
    updateStayEncounter(id, { location: [...closeOpenLocations(node, now), { location: { reference: `Location/${place.id}`, display: place.name }, status: "active", period: { start: now } }] }),
    actor,
    { timeoutMs: 60_000 },
  );
  await setBedStatus(gateway, actor, place.id, BED_STATUS_CODES.occupied);
  if (current) await releasePlace(gateway, actor, current.id);
}

/** The Encounter's locations with the open ones (active) closed at `now`: where the patient has been stays on record. */
function closeOpenLocations(node: StayEncounterNode, now: string) {
  return (node.location ?? []).map((entry) => {
    const display = entry.location?.display;
    const open = entry.status === "active" || !entry.period?.end;
    return {
      location: { reference: entry.location?.reference ?? "", ...(display ? { display } : {}) },
      status: open ? "completed" : (entry.status ?? "completed"),
      period: stripEmpty({ start: entry.period?.start ?? undefined, end: open ? now : (entry.period?.end ?? undefined) }),
    };
  });
}

/** A planned admission that will not happen: its held bed or room is given back. */
export async function cancelStay(gateway: GraphQLClient, actor: Actor, id: string): Promise<void> {
  const node = await readStay(gateway, actor, id);
  if (node.status !== "planned") throw new ConflictError("Only a planned admission can be cancelled");
  await gateway.execute(updateStayEncounter(id, { status: "cancelled", statusHistory: advanceHistory(node, "cancelled", instant(), true) }), actor);
  const place = placeOf(node);
  if (place) await releasePlace(gateway, actor, place.id);
}

/** The stay ends: the Encounter is finished, and the bed goes to housekeeping until someone marks it free. */
export async function dischargeStay(gateway: GraphQLClient, actor: Actor, id: string): Promise<void> {
  const node = await readStay(gateway, actor, id);
  if (node.status !== "in-progress") throw new ConflictError("Only a patient who is in the hospital can be discharged");
  const now = instant();
  const place = placeOf(node);
  await gateway.execute(
    updateStayEncounter(id, {
      status: "finished",
      period: { start: node.period?.start ?? now, end: now },
      ...((node.location ?? []).length > 0 ? { location: closeOpenLocations(node, now) } : {}),
      statusHistory: advanceHistory(node, "finished", now),
    }),
    actor,
  );
  if (place) {
    const location = (await gateway.execute(getStayLocation(place.id), actor)).getFhirLocation;
    if (location && kindOf(location) !== "wa" && kindOf(location) !== null) await setBedStatus(gateway, actor, place.id, BED_STATUS_CODES.housekeeping);
  }
}

// ───────────────────────── reading stays ─────────────────────────

function toPatient(raw: Raw | undefined, fallbackId: string): Admission["patient"] {
  if (!raw) return { id: fallbackId, name: fallbackId, identifier: "", gender: "", age: "" };
  return {
    id: fallbackId,
    name: humanName(raw.name) || fallbackId,
    identifier: patientIdentifier(raw),
    gender: asText(raw.gender),
    age: String(ageInYears(asText(raw.birthDate), new Date()) ?? ""),
  };
}

/** The Encounters as stays; their patients are the `included` Patient resources. */
export function toAdmissions(encounters: StayEncounterNode[], included: Raw[] | null | undefined): Admission[] {
  const patients = new Map<string, Raw>();
  for (const resource of included ?? []) if (asText(resource.resourceType) === "Patient") patients.set(keyOf(resource), resource);
  return encounters.map((node) => {
    const patientId = idFrom(node.subject?.reference, "Patient");
    const place = placeOf(node);
    const first = asRecord(asList(node.statusHistory)[0]);
    return {
      id: node.id,
      status: node.status,
      patient: toPatient(patients.get(`Patient/${patientId}`), patientId),
      place,
      start: node.period?.start ?? "",
      end: node.period?.end ?? "",
      requestedAt: asText(asRecord(first.period).start),
      reason: node.reasonCode?.map((concept) => concept.text || concept.coding?.[0]?.display || "").find(Boolean) ?? "",
      requestedBy: node.participant?.map((item) => item.individual?.display ?? "").find(Boolean) ?? "",
      practitionerId: idFrom(node.participant?.[0]?.individual?.reference, "Practitioner"),
      outpatientEncounterId: idFrom(node.partOf?.reference, "Encounter"),
      classCode: node.class?.code ?? "",
      history: (node.statusHistory ?? []).map((entry) => ({ status: entry.status, start: entry.period?.start ?? "", end: entry.period?.end ?? "" })),
    };
  });
}

/** One stay for the quick view: the stay, the Encounter and the patient as FHIR JSON. Null when it is not an inpatient stay of this clinic. */
export async function viewStay(gateway: GraphQLClient, actor: Actor, id: string): Promise<{ entity: Admission; fhir: Record<string, unknown>; related: { title: string; fhir: Record<string, unknown> }[] } | null> {
  const data = (await gateway.execute(searchStayEncounters([{ name: "_id", value: id }], 1), actor)).searchFhirEncounters;
  const node = data.encounters[0];
  if (!node) return null;
  const patient = (data.included ?? []).find((resource) => asText(resource.resourceType) === "Patient");
  return { entity: toAdmissions([node], data.included)[0], fhir: toFhirJson("Encounter", node), related: patient ? [{ title: "Patient", fhir: patient }] : [] };
}

/** Inpatient stays matching FHIR search `params` (newest first, up to 100). */
export async function readStays(gateway: GraphQLClient, actor: Actor, params: { name: string; value: string }[]): Promise<Admission[]> {
  const data = (await gateway.execute(searchStayEncounters(params), actor)).searchFhirEncounters;
  return toAdmissions(data.encounters, data.included);
}
