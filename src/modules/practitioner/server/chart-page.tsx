import "server-only";

import { notFound } from "next/navigation";
import { FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { ChartWorkspace } from "../client/chart-workspace";
import { periodOf, type Visit } from "../entities/chart";
import { DEMO_DOCTOR, getClinicToday, getInpatientVisits, getOutpatientVisits } from "./mock/worklist";

/** One encounter's chart. Check order: permission first, then whether the encounter exists. */
export async function ChartPage({ params, kind }: { params: Promise<{ id: string }>; kind: Visit["kind"] }) {
  const { id } = await params;
  await requirePermission(kind === "inpatient" ? "practitioner-inpatients:read" : "practitioner-appointments:read");

  const visit = (kind === "inpatient" ? getInpatientVisits() : getOutpatientVisits()).find((item) => item.id === id);
  if (!visit) notFound();

  return (
    // A new visit to the page starts with an empty form.
    <FreshOnNavigation resetKey={id}>
      <ChartWorkspace visit={visit} doctor={DEMO_DOCTOR} period={periodOf(visit.start, getClinicToday())} />
    </FreshOnNavigation>
  );
}
