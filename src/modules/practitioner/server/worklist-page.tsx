import "server-only";

import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { VisitTable } from "../client/visit-table";
import { getClinicToday, getInpatientVisits, getOutpatientVisits } from "./mock/worklist";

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
  // The clinic's day is decided here, so the server and the browser agree on what "today" is.
  const today = getClinicToday();
  return <VisitTable view={view} today={today} visits={view === "inpatients" ? getInpatientVisits() : getOutpatientVisits()} />;
}
