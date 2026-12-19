import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { assertPermission } from "@/modules/shared/server/auth/assert-permission";
import { getGatewayToken } from "@/modules/shared/server/auth/gateway-token";
import { toActionError } from "@/modules/shared/server/errors";

/** The address of the in-person diarization socket, from the agents' base address (http becomes ws). */
function socketUrl(base: string): string {
  const url = new URL(base);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.pathname = `${url.pathname.replace(/\/$/, "")}/ws/diarize`;
  return url.toString();
}

/**
 * GET /api/practitioner/scribe-session: what the browser needs to open the diarization socket, which takes the microphone
 * straight from the doctor's browser. The agents verify the doctor's own IAM token (a short-lived one), so the browser is
 * handed that and the socket address; the agents' base address itself stays on the server. Needs `consultation_note:update`.
 */
export async function GET() {
  try {
    await assertPermission("consultation_note:update");
    const base = process.env.INPERSON_AGENT_URL;
    if (!base) return NextResponse.json({ code: "INTERNAL" }, { status: 500 });
    return NextResponse.json({ token: await getGatewayToken(), wsUrl: socketUrl(base) }, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    // Next's own throws (connection() while prerendering, redirects) must pass through, not be logged as failures.
    unstable_rethrow(error);
    const failure = toActionError(error, { action: "practitioner.scribe.session" });
    const status = failure.code === "UNAUTHENTICATED" ? 401 : failure.code === "FORBIDDEN" ? 403 : 502;
    return NextResponse.json(failure, { status });
  }
}
