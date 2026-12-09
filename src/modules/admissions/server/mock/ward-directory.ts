import "server-only";

import { buildAdmission, type AdmissionType, type AttendingDoctor, type Bed, type BedState, type Room, type Ward, type WardKind, withAdmissions } from "../../entities/admission";
import type { Coding, Location } from "../../entities/fhir";

/**
 * DEMO DATA: invented wards, rooms and beds as FHIR R4 Location resources, plus the patients already in some of the
 * beds. Replace with gateway reads (Location tree, in-progress inpatient Encounters) when the admission operations exist.
 */

const PHYSICAL = "http://terminology.hl7.org/CodeSystem/location-physical-type";
const BED_STATUS = "http://terminology.hl7.org/CodeSystem/v2-0116";
const STATUS_CODE: Record<BedState, string> = { free: "U", occupied: "O", cleaning: "H", closed: "C" };

interface WardPlan {
  id: string;
  name: string;
  kind: WardKind;
  place: string;
  gender?: "male" | "female";
  /** Room name, and one letter per bed: f free, o occupied, c cleaning, x closed. */
  rooms: [string, string][];
}

const PLANS: WardPlan[] = [
  { id: "gwm", name: "Male General Ward", kind: "general", place: "Main block, Ground floor", gender: "male", rooms: [["Bay A", "ofofcf"], ["Bay B", "ffooff"]] },
  { id: "gwf", name: "Female General Ward", kind: "general", place: "Main block, Ground floor", gender: "female", rooms: [["Bay A", "foofof"], ["Bay B", "offfxf"]] },
  { id: "spw", name: "Semi-private Ward", kind: "semiPrivate", place: "Main block, First floor", rooms: [["Room 101", "of"], ["Room 102", "ff"], ["Room 103", "oo"], ["Room 104", "cf"]] },
  { id: "pvt", name: "Private Rooms", kind: "private", place: "Main block, Second floor", rooms: [["Room 201", "o"], ["Room 202", "f"], ["Room 203", "f"], ["Room 204", "o"], ["Room 205", "c"], ["Room 206", "f"]] },
  { id: "icu", name: "Intensive Care Unit", kind: "icu", place: "Critical care block, First floor", rooms: [["ICU", "oofofx"]] },
];

const STATE_OF: Record<string, BedState> = { f: "free", o: "free", c: "cleaning", x: "closed" };

const location = (id: string, name: string, physical: "wa" | "ro" | "bd", partOf?: string, operationalStatus?: Coding): Location => ({
  resourceType: "Location",
  id,
  status: "active",
  name,
  physicalType: { coding: [{ system: PHYSICAL, code: physical }] },
  ...(partOf ? { partOf: { reference: `Location/${partOf}` } } : {}),
  ...(operationalStatus ? { operationalStatus } : {}),
});

export const ATTENDING_DOCTORS: AttendingDoctor[] = [
  { id: "demo-pract-1", name: "Dr. Arjun Menon", specialty: "Gastroenterology" },
  { id: "demo-pract-2", name: "Dr. Kavitha Raman", specialty: "Hepatology" },
  { id: "demo-pract-3", name: "Dr. Suresh Babu", specialty: "General surgery" },
  { id: "demo-pract-4", name: "Dr. Farhana Ali", specialty: "General medicine" },
  { id: "demo-pract-5", name: "Dr. Vikram Iyer", specialty: "Critical care" },
  { id: "demo-pract-6", name: "Dr. Meera Nair", specialty: "General medicine" },
];

const PEOPLE = {
  male: ["Ramesh Kumar", "Selvam Raj", "Imran Sheikh", "Joseph Mathew", "Prakash Rao", "Murugan S", "Anil Joshi", "Karthik V"],
  female: ["Lakshmi Devi", "Fathima Begum", "Saroja Ammal", "Priya Sharma", "Mary Thomas", "Deepa N", "Anitha R", "Geetha M"],
};
const REASONS = ["Acute pancreatitis", "Upper GI bleed", "Jaundice for evaluation", "Appendicitis", "Liver cirrhosis, ascites", "Gallstones for surgery", "Severe dehydration"];
const TYPES: AdmissionType[] = ["EM", "UR", "EL"];

const bedId = (ward: string, room: number, bed: number) => `demo-bed-${ward}-${room + 1}-${bed + 1}`;
const bedName = (plan: WardPlan, room: number, bed: number) => {
  const before = plan.rooms.slice(0, room).reduce((sum, [, beds]) => sum + beds.length, 0);
  return `${plan.id.toUpperCase()}-${String(before + bed + 1).padStart(2, "0")}`;
};

export interface WardDirectory {
  wards: Ward[];
  doctors: AttendingDoctor[];
}

/** The wards as they are now. Call at request time (admission times are counted back from the clock). */
export function getWardDirectory(now = Date.now()): WardDirectory {
  const empty: Ward[] = PLANS.map((plan) => ({
    id: plan.id,
    name: plan.name,
    kind: plan.kind,
    place: plan.place,
    gender: plan.gender,
    rooms: plan.rooms.map(([roomName, letters], r): Room => {
      const roomId = `demo-room-${plan.id}-${r + 1}`;
      return {
        id: roomId,
        name: roomName,
        beds: [...letters].map((letter, b): Bed => {
          const state = STATE_OF[letter];
          const resource = location(bedId(plan.id, r, b), bedName(plan, r, b), "bd", roomId, { system: BED_STATUS, code: STATUS_CODE[state] });
          return { id: resource.id, name: resource.name, state };
        }),
      };
    }),
  }));

  let index = 0;
  const admissions = PLANS.flatMap((plan, w) =>
    plan.rooms.flatMap(([, letters], r) =>
      [...letters].flatMap((letter, b) => {
        if (letter !== "o") return [];
        const i = index++;
        const ward = empty[w];
        const room = ward.rooms[r];
        const gender = plan.gender ?? (i % 2 ? "female" : "male");
        return [
          buildAdmission({
            id: `demo-enc-${i + 1}`,
            patient: { id: `demo-inpatient-${i + 1}`, name: PEOPLE[gender][i % PEOPLE[gender].length] },
            doctor: ATTENDING_DOCTORS[plan.kind === "icu" ? 4 : i % 4],
            place: { ward, room, bed: room.beds[b] },
            type: plan.kind === "icu" ? "EM" : TYPES[i % TYPES.length],
            source: "outp",
            diet: "",
            reason: REASONS[i % REASONS.length],
            start: new Date(now - (((i * 7) % 6) * 24 + ((i * 5) % 11) + 2) * 3_600_000).toISOString(),
          }),
        ];
      }),
    ),
  );

  return { wards: withAdmissions(empty, admissions), doctors: ATTENDING_DOCTORS };
}
