import "server-only";

import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { LifestyleForm } from "../client/lifestyle-form";
import { nursePaths } from "../entities/paths";
import { NurseGate } from "./nurse-gate";
import { saveLifestyleAction } from "./actions/lifestyle";
import { getVisitController } from "./interface-adapters/visits";
import { getLastLifestyleController, getLifestyleController } from "./interface-adapters/lifestyle";

/** Add a lifestyle entry (`entryId` absent) or change one, on a page of its own. Check order: permission, the appointment, the entry. */
export async function LifestyleFormPage({ params }: { params: Promise<{ id: string; entryId?: string }> }) {
  const { id, entryId } = await params;
  await requirePermission(entryId ? "observation:update" : "observation:create");

  return (
    <NurseGate>
      {async () => {
        const visit = await loadForPage(() => getVisitController(id));
        if (visit.error) return <FormServerError error={visit.error} />;
        if (!visit.data) notFound();

        const lifestyle = await loadForPage(() => getLifestyleController(id));
        if (lifestyle.error) return <FormServerError error={lifestyle.error} />;

        // A completed visit is read only: back to the list, which says so.
        if (lifestyle.data.locked) redirect({ href: nursePaths.lifestyleTab(id), locale: await getLocale() });

        const entry = entryId ? (lifestyle.data.entries.find((item) => item.id === entryId) ?? null) : null;
        if (entryId && !entry) notFound();

        // Only a new entry starts from the last one; a failed read just means an empty form.
        let previous = null;
        if (!entry) {
          const last = await loadForPage(() => getLastLifestyleController(id));
          previous = last.error ? null : last.data;
        }

        return (
          <FreshOnNavigation resetKey={`${id}/${entryId ?? "new"}`}>
            <LifestyleForm appointmentId={id} patient={{ name: visit.data.patient.name, identifier: visit.data.patient.identifier }} entry={entry} previous={previous} action={saveLifestyleAction} />
          </FreshOnNavigation>
        );
      }}
    </NurseGate>
  );
}
