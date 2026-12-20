import "server-only";

import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { VitalsForm } from "../client/vitals-form";
import { nursePaths } from "../entities/paths";
import { NurseGate } from "./nurse-gate";
import { saveVitalsAction } from "./actions/vitals";
import { getVisitController } from "./interface-adapters/visits";
import { getVitalsController } from "./interface-adapters/vitals";

/** Add a reading (`readingId` absent) or change one, on a page of its own. Check order: permission, the appointment, the reading. */
export async function VitalsFormPage({ params }: { params: Promise<{ id: string; readingId?: string }> }) {
  const { id, readingId } = await params;
  await requirePermission(readingId ? "observation:update" : "observation:create");

  return (
    <NurseGate>
      {async () => {
        const visit = await loadForPage(() => getVisitController(id));
        if (visit.error) return <FormServerError error={visit.error} />;
        if (!visit.data) notFound();

        const vitals = await loadForPage(() => getVitalsController(id));
        if (vitals.error) return <FormServerError error={vitals.error} />;

        // A completed visit is read only: back to the list, which says so.
        if (vitals.data.locked) redirect({ href: nursePaths.visit(id), locale: await getLocale() });

        const reading = readingId ? (vitals.data.readings.find((item) => item.id === readingId) ?? null) : null;
        if (readingId && !reading) notFound();

        return (
          <FreshOnNavigation resetKey={`${id}/${readingId ?? "new"}`}>
            <VitalsForm appointmentId={id} patient={{ name: visit.data.patient.name, identifier: visit.data.patient.identifier }} reading={reading} action={saveVitalsAction} />
          </FreshOnNavigation>
        );
      }}
    </NurseGate>
  );
}
