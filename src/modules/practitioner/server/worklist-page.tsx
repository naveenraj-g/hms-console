import "server-only";

import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { FormServerError } from "@/modules/shared/client/forms";
import { readListFilter, readRangeFilter, type UrlParams } from "@/modules/shared/entities/table/url-filters";
import { StayTable } from "../client/stay-table";
import { VisitTable } from "../client/visit-table";
import { PERIODS, VISIT_STATUSES, countByPeriod, filterAppointments, type VisitFilters } from "../entities/chart";
import { STAY_PAST_STATUSES, STAY_PERIODS, countByStayPeriod, filterStays } from "../entities/stays";
import { listMyStaysController } from "./interface-adapters/admissions";
import { listMyVisitsController } from "./interface-adapters/visits";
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
        if (view === "inpatients") {
          // The doctor's own stays; the tab and the status filter are in the address and applied here, before the rows are sent.
          const stays = await loadForPage(() => listMyStaysController(doctor.id));
          if (stays.error) return <FormServerError error={stays.error} />;
          const period = STAY_PERIODS.find((value) => value === when) ?? "progress";
          return <StayTable stays={filterStays(stays.data, period, readListFilter(query, "status", STAY_PAST_STATUSES))} period={period} counts={countByStayPeriod(stays.data)} />;
        }
        const result = await loadForPage(() => listMyVisitsController(doctor.id));
        if (result.error) return <FormServerError error={result.error} />;
        const { today, visits } = result.data;
        return <VisitTable view={view} today={today} visits={filterAppointments(visits, today, filters)} period={filters.period} counts={countByPeriod(visits, today)} />;
      }}
    </PractitionerGate>
  );
}
