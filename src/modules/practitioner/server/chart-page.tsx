import "server-only";

import { notFound } from "next/navigation";
import { FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { ChartWorkspace } from "../client/chart-workspace";
import { periodOf, type Visit } from "../entities/chart";
import { getMyVisitController } from "./interface-adapters/visits";
import { getClinicToday, getInpatientVisits } from "./mock/worklist";
import { PractitionerGate } from "./practitioner-gate";

/** One encounter's chart. Check order: permission first, then whether the encounter exists. */
export async function ChartPage({ params, kind }: { params: Promise<{ id: string }>; kind: Visit["kind"] }) {
  const { id } = await params;
  await requirePermission(kind === "inpatient" ? "practitioner-inpatients:read" : "practitioner-appointments:read");

  return (
    <PractitionerGate>
      {async (doctor) => {
        // Outpatients are this doctor's real appointments; the ward round is still a demo.
        const visit = kind === "inpatient" ? getInpatientVisits().find((item) => item.id === id) : await getMyVisitController(doctor.id, id);
        if (!visit) notFound();
        return (
          // A new visit to the page starts with an empty form.
          <FreshOnNavigation resetKey={id}>
            <ChartWorkspace visit={visit} doctor={doctor.name} period={periodOf(visit.start, getClinicToday())} />
          </FreshOnNavigation>
        );
      }}
    </PractitionerGate>
  );
}
