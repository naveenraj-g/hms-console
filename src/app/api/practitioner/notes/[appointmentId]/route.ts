import { NextResponse } from "next/server";
import { getNoteController } from "@/modules/practitioner/server/interface-adapters/notes";
import { assertPermission } from "@/modules/shared/server/auth/assert-permission";
import { toActionError } from "@/modules/shared/server/errors";

const ID = /^[A-Za-z0-9\-.]{1,64}$/;

/** GET /api/practitioner/notes/<appointmentId>: the doctor's consultation note of an appointment, as the HMS server has it now. */
export async function GET(_request: Request, { params }: { params: Promise<{ appointmentId: string }> }) {
  const { appointmentId } = await params;
  if (!ID.test(appointmentId)) return NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  try {
    await assertPermission("consultation_note:read");
    const note = await getNoteController(appointmentId);
    return note ? NextResponse.json(note, { headers: { "cache-control": "no-store" } }) : NextResponse.json({ code: "NOT_FOUND" }, { status: 404 });
  } catch (error) {
    const failure = toActionError(error, { action: "practitioner.note.read" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : failure.code === "NOT_FOUND" ? 404 : 502;
    return NextResponse.json(failure, { status });
  }
}
