import "server-only";

import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { FreshOnNavigation } from "@/modules/shared/client/forms";
import { fileNestBrowserConfig } from "@/modules/shared/server/filenest";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import type { Discipline } from "@/modules/shared/entities/diagnostics/order";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { Bench } from "../client/bench";
import { Worklist } from "../client/worklist";
import { getLabSeed } from "./mock/orders";

/** File storage may not be set up (see .env.example); a report can then be released without a file. */
function getFileConfig() {
  try {
    return fileNestBrowserConfig();
  } catch {
    return null;
  }
}

/** The Pathology or Radiology worklist. */
export async function LabListPage({ discipline }: { discipline: Discipline }) {
  const t = await getTranslations("laboratory.worklist");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t(`${discipline}.title`)}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t(`${discipline}.intro`)}</p>
      </header>
      <Suspense fallback={<DataTableSkeleton columns={5} rows={8} />}>
        <List discipline={discipline} />
      </Suspense>
    </div>
  );
}

async function List({ discipline }: { discipline: Discipline }) {
  await requirePermission(`laboratory-${discipline}:read`);
  return <Worklist discipline={discipline} seed={getLabSeed()} fileConfig={getFileConfig()} />;
}

/** One patient's tests at one desk. Orders placed by a doctor exist only in the browser, so there is no 404 here. */
export function LabBenchPage({ discipline, params }: { discipline: Discipline; params: Promise<{ patientId: string }> }) {
  return (
    <div className="mx-auto w-full max-w-7xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Patient discipline={discipline} params={params} />
      </Suspense>
    </div>
  );
}

async function Patient({ discipline, params }: { discipline: Discipline; params: Promise<{ patientId: string }> }) {
  const { patientId } = await params;
  await requirePermission(`laboratory-${discipline}:read`);

  return (
    // A new visit to the page starts with empty fields.
    <FreshOnNavigation resetKey={patientId}>
      <Bench discipline={discipline} patientId={patientId} seed={getLabSeed()} fileConfig={getFileConfig()} />
    </FreshOnNavigation>
  );
}
