import { connection } from "next/server";

/**
 * Liveness probe for the load balancer, Docker's HEALTHCHECK and uptime monitors. It answers 200 while the server runs and
 * checks nothing else on purpose: a slow gateway or IAM must not make the platform restart a healthy app. No session is needed
 * (the sign-in gate skips `/api`) and nothing private is returned.
 */
export async function GET() {
  // Without this, Cache Components would prerender the answer once at build time and serve it forever.
  await connection();
  return Response.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } });
}
