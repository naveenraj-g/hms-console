import { ClinicHeader } from "@/modules/marketing/client/clinic/clinic-header";
import { CtaBand } from "@/modules/marketing/client/cta-band";
import { SiteHeader } from "@/modules/marketing/client/site-header";
import { getSession } from "@/modules/shared/server/auth/get-session";

/** Server wrappers that resolve the session and pass a plain boolean to the UI. */
export async function HeaderWithSession() {
  const session = await getSession();
  return <SiteHeader signedIn={!!session} />;
}

export async function CtaWithSession() {
  const session = await getSession();
  return <CtaBand signedIn={!!session} />;
}

export async function ClinicHeaderWithSession() {
  const session = await getSession();
  return <ClinicHeader signedIn={!!session} />;
}
