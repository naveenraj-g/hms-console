import "server-only";

import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { FormServerError } from "@/modules/shared/client/forms";
import { VisitTable } from "../client/visit-table";
import { listMyVisitsController } from "./interface-adapters/visits";
import { getClinicToday, getInpatientVisits } from "./mock/worklist";
import { PractitionerGate } from "./practitioner-gate";

type View = "appointments" | "inpatients";

/** The frame of the doctor's two lists; each page passes which one it is. */
export async function WorklistPage({ view }: { view: View }) {
  const t = await getTranslations("practitioner.worklist");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t(`${view}.title`)}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t(`${view}.intro`)}</p>
      </header>
      <Suspense fallback={<DataTableSkeleton columns={5} rows={8} />}>
        <List view={view} />
      </Suspense>
    </div>
  );
}

async function List({ view }: { view: View }) {
  await requirePermission(`practitioner-${view}:read`);
  return (
    <PractitionerGate>
      {async (doctor) => {
        // The clinic's day is decided on the server, so it and the browser agree on what "today" is.
        if (view === "inpatients") return <VisitTable view={view} today={getClinicToday()} visits={getInpatientVisits()} />;
        const result = await loadForPage(() => listMyVisitsController(doctor.id));
        if (result.error) return <FormServerError error={result.error} />;
        return <VisitTable view={view} today={result.data.today} visits={result.data.visits} />;
      }}
    </PractitionerGate>
  );
}
