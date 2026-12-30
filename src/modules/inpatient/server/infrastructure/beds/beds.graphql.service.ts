import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ConflictError, NotFoundError } from "@/modules/shared/server/errors";
import { readStayPlaces, readStays, setBedStatus } from "@/modules/shared/server/encounters/inpatient";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { BedRow } from "../../../entities/beds";
import type { BedsService } from "../../domain/beds.service";

/** The wards, rooms and beds with their patients, through the gateway (needs `location:read|update`, `encounter:read`). */
export class BedsGraphqlService implements BedsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor): Promise<BedRow[]> {
    const [places, stays] = await Promise.all([readStayPlaces(this.gateway, actor, { roomBeds: true }), readStays(this.gateway, actor, [{ name: "status", value: "in-progress" }])]);
    const now = Date.now();
    const occupants = new Map(
      stays.flatMap((stay) => {
        if (!stay.place) return [];
        const since = stay.start || stay.requestedAt;
        const minutes = since ? Math.max(0, Math.round((now - Date.parse(since)) / 60_000)) : 0;
        return [[stay.place.id, { patientId: stay.patient.id, name: stay.patient.name, encounterId: stay.id, since, minutes }] as const];
      }),
    );
    const kinds = new Map(places.map((place) => [place.id, place.kind]));
    return places.map((place) => ({ ...place, occupant: occupants.get(place.id) ?? null, inRoom: place.kind === "bd" && kinds.get(place.path.at(-1)?.id ?? "") === "ro" }));
  }

  async setStatus(actor: Actor, placeId: string, code: string): Promise<void> {
    const bed = (await this.list(actor)).find((row) => row.id === placeId && row.kind !== "wa");
    if (!bed) throw new NotFoundError("This bed was not found");
    // A bed with a patient is freed by discharging the patient, not by hand.
    if (bed.occupant) throw new ConflictError("A patient is in this bed: discharge the patient first");
    await setBedStatus(this.gateway, actor, placeId, code);
  }
}
