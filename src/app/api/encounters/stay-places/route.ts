import { NextResponse } from "next/server";
import { getActor } from "@/modules/shared/server/auth/actor";
import { toActionError } from "@/modules/shared/server/errors";
import { readStayPlaces } from "@/modules/shared/server/encounters/inpatient";
import { graphQLClient } from "@/modules/shared/server/graphql";

/**
 * GET /api/encounters/stay-places : the clinic's active wards, rooms and beds with their occupancy, for the admission
 * dialog's picker (the doctor's and the coordinator's alike). Read through the gateway with the caller's own token, so the
 * gateway's `location:read` decides who may see them.
 */
export async function GET() {
  try {
    return NextResponse.json({ items: await readStayPlaces(graphQLClient, await getActor()) });
  } catch (error) {
    const failure = toActionError(error, { action: "encounters.stayPlaces" });
    return NextResponse.json(failure, { status: failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502 });
  }
}
