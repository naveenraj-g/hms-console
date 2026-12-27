import "server-only";

import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { FormServerError } from "@/modules/shared/client/forms";
import { readListFilter, readRangeFilter, type UrlParams } from "@/modules/shared/entities/table/url-filters";
import { VisitTable } from "../client/visit-table";
import { PERIODS, VISIT_STATUSES, countByPeriod, filterAppointments, type VisitFilters } from "../entities/chart";
import { listMyVisitsController } from "./interface-adapters/visits";
import { getClinicToday, getInpatientVisits } from "./mock/worklist";
import { PractitionerGate } from "./practitioner-gate";

type View = "appointments" | "inpatients";

/** The frame of the doctor's two lists; each page passes which one it is. */
export async function WorklistPage({ view, searchParams }: { view: View; searchParams: Promise<UrlParams> }) {
  const t = await getTranslations("practitioner.worklist");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t(`${view}.title`)}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t(`${view}.intro`)}</p>
      </header>
      <Suspense fallback={<DataTableSkeleton columns={5} rows={8} />}>
        <List view={view} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ view, searchParams }: { view: View; searchParams: Promise<UrlParams> }) {
  await requirePermission(`practitioner-${view}:read`);
  // The period, status and time filters are in the address; the server applies them before it sends the rows.
  const query = await searchParams;
  const when = Array.isArray(query.when) ? query.when[0] : query.when;
  const filters: VisitFilters = {
    period: PERIODS.find((value) => value === when) ?? "today",
    status: readListFilter(query, "status", VISIT_STATUSES),
    start: readRangeFilter(query, "start"),
  };
  return (
    <PractitionerGate>
      {async (doctor) => {
        // The clinic's day is decided on the server, so it and the browser agree on what "today" is.
        if (view === "inpatients") return <VisitTable view={view} today={getClinicToday()} visits={getInpatientVisits()} period="today" counts={{ today: 0, upcoming: 0, past: 0 }} />;
        const result = await loadForPage(() => listMyVisitsController(doctor.id));
        if (result.error) return <FormServerError error={result.error} />;
        const { today, visits } = result.data;
        return <VisitTable view={view} today={today} visits={filterAppointments(visits, today, filters)} period={filters.period} counts={countByPeriod(visits, today)} />;
      }}
    </PractitionerGate>
  );
}
