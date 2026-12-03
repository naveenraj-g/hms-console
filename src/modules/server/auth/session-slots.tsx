import { CtaBand } from "@/modules/client/marketing/cta-band";
import { SiteHeader } from "@/modules/client/marketing/site-header";
import { getSession } from "./get-session";

/** Server wrappers that resolve the session and pass a plain boolean to the UI. */
export async function HeaderWithSession() {
  const session = await getSession();
  return <SiteHeader signedIn={!!session} />;
}

export async function CtaWithSession() {
  const session = await getSession();
  return <CtaBand signedIn={!!session} />;
}
