import "server-only";

import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { readListFilter, readRangeFilter, type UrlParams } from "@/modules/shared/entities/table/url-filters";
import { OutpatientList } from "../client/outpatient-list";
import { NURSE_VISIT_STATUSES, filterVisits } from "../entities/visit";
import { NurseGate } from "./nurse-gate";
import { listTodaysVisitsController } from "./interface-adapters/visits";

/** The nurse's outpatient page: today's appointments, to open one and record the vitals. */
export async function OutpatientPage({ searchParams }: { searchParams: Promise<UrlParams> }) {
  const t = await getTranslations("nurse.outpatient");
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<DataTableSkeleton columns={6} rows={6} />}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: { searchParams: Promise<UrlParams> }) {
  await requirePermission("nurse-outpatient:read");
  // The filters are in the address; the server applies them before it sends the rows.
  const query = await searchParams;
  const filters = { status: readListFilter(query, "status", NURSE_VISIT_STATUSES), time: readRangeFilter(query, "time") };
  return (
    <NurseGate>
      {async () => {
        const result = await loadForPage(() => listTodaysVisitsController());
        if (result.error) return <FormServerError error={result.error} />;
        return <OutpatientList visits={filterVisits(result.data.visits, filters)} />;
      }}
    </NurseGate>
  );
}
