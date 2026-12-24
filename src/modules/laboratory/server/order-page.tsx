import "server-only";

import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { FormServerError } from "@/modules/shared/client/forms";
import { FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { OrderWorkspace } from "../client/order-workspace";
import type { Discipline } from "@/modules/shared/entities/diagnostics/order";
import { recordSampleAction, recordScanAction, releaseReportAction, saveResultsAction } from "./actions/work";
import { LabGate } from "./lab-gate";
import { getWorkController } from "./interface-adapters/work";

/** One accepted order: the sample (pathology) or scan (radiology), the values and the report. */
export function LabOrderPage({ discipline, params }: { discipline: Discipline; params: Promise<{ orderId: string }> }) {
  return (
    <div className="mx-auto w-full max-w-4xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Order discipline={discipline} params={params} />
      </Suspense>
    </div>
  );
}

async function Order({ discipline, params }: { discipline: Discipline; params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  await requirePermission(`laboratory-${discipline}:read`);
  return (
    <LabGate>
      {async () => {
        const result = await loadForPage(() => getWorkController(orderId, discipline));
        if (result.error) return <FormServerError error={result.error} />;
        return (
          // The key makes the forms start from what is saved after every change.
          <FreshOnNavigation resetKey={`${orderId}:${result.data.sample?.id ?? ""}:${result.data.results.length}:${result.data.report?.status ?? ""}`}>
            <OrderWorkspace work={result.data} actions={{ recordSample: recordSampleAction, recordScan: recordScanAction, saveResults: saveResultsAction, releaseReport: releaseReportAction }} />
          </FreshOnNavigation>
        );
      }}
    </LabGate>
  );
}
