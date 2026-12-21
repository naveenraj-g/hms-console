import "server-only";

import { notFound } from "next/navigation";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { VisitWorkspace } from "../client/visit-workspace";
import { NurseGate } from "./nurse-gate";
import { getVisitController } from "./interface-adapters/visits";
import { getLifestyleController } from "./interface-adapters/lifestyle";
import { getVitalsController } from "./interface-adapters/vitals";

/** One appointment's vitals. Check order: permission first, then whether the appointment exists. */
export async function VitalsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requirePermission("nurse-outpatient:read");

  return (
    <NurseGate>
      {async () => {
        const visit = await loadForPage(() => getVisitController(id));
        if (visit.error) return <FormServerError error={visit.error} />;
        if (!visit.data) notFound();

        const vitals = await loadForPage(() => getVitalsController(id));
        if (vitals.error) return <FormServerError error={vitals.error} />;

        const lifestyle = await loadForPage(() => getLifestyleController(id));
        if (lifestyle.error) return <FormServerError error={lifestyle.error} />;

        return (
          <FreshOnNavigation resetKey={id}>
            <VisitWorkspace visit={visit.data} vitals={vitals.data} lifestyle={lifestyle.data} />
          </FreshOnNavigation>
        );
      }}
    </NurseGate>
  );
}
