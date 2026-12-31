import "server-only";

import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { WardList } from "../client/ward-list";
import { NurseGate } from "./nurse-gate";
import { listWardController } from "./interface-adapters/stay-chart";

/** The nurse's inpatient page: every patient in a bed, to open one and write the chart. */
export async function WardPage() {
  const t = await getTranslations("nurse.ward");
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<DataTableSkeleton columns={6} rows={6} />}>
        <List />
      </Suspense>
    </div>
  );
}

async function List() {
  await requirePermission("nurse-inpatient:read");
  return (
    <NurseGate>
      {async () => {
        const result = await loadForPage(() => listWardController());
        if (result.error) return <FormServerError error={result.error} />;
        return <WardList stays={result.data.stays} now={result.data.now} />;
      }}
    </NurseGate>
  );
}
