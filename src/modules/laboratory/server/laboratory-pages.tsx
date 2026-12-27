import "server-only";

import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { readListFilter, readRangeFilter } from "@/modules/shared/entities/table/url-filters";
import { PAYMENT_STATES } from "../entities/lab-order";
import { Skeleton } from "@/components/ui/skeleton";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import type { Discipline } from "@/modules/shared/entities/diagnostics/order";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { FormServerError } from "@/modules/shared/client/forms";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { ArrowLeftIcon } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { LabPatientsTable } from "../client/patients-table";
import { OrdersList } from "../client/orders-list";
import { labPatientsQueryConfig } from "../entities/lab-patient";
import { laboratoryPaths } from "../entities/paths";
import { getPatientDeskController, listLabPatientsController } from "./interface-adapters/patients";
import { respondToOrderAction } from "./actions/orders";
import { LabGate } from "./lab-gate";

/** The Pathology or Radiology desk: the clinic's patients. */
export async function LabListPage({ discipline, searchParams }: { discipline: Discipline; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = await getTranslations("laboratory.worklist");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t(`${discipline}.title`)}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t(`${discipline}.intro`)}</p>
      </header>
      <Suspense fallback={<DataTableSkeleton columns={5} rows={8} />}>
        <List discipline={discipline} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ discipline, searchParams }: { discipline: Discipline; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePermission(`laboratory-${discipline}:read`);
  // Both desks start with the clinic's real patients.
  const query = parseTableQuery(await searchParams, labPatientsQueryConfig);
  return (
    <LabGate>
      {async () => {
        const result = await loadForPage(() => listLabPatientsController(query));
        if (result.error) return <FormServerError error={result.error} />;
        return <LabPatientsTable rows={result.data.rows} rowCount={result.data.rowCount} discipline={discipline} />;
      }}
    </LabGate>
  );
}

/** One patient and their tests at one desk. */
export function LabBenchPage({ discipline, params, searchParams }: { discipline: Discipline; params: Promise<{ patientId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <div className="mx-auto w-full max-w-7xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Patient discipline={discipline} params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Patient({ discipline, params, searchParams }: { discipline: Discipline; params: Promise<{ patientId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { patientId } = await params;
  await requirePermission(`laboratory-${discipline}:read`);
  // The filters are in the address; the server applies them before it sends the orders.
  const query = await searchParams;
  const filters = { ordered: readRangeFilter(query, "ordered"), payment: readListFilter(query, "payment", PAYMENT_STATES) };

  return <PatientOrders discipline={discipline} patientId={patientId} filters={filters} />;
}

/** One patient and every order of theirs at this desk (to accept, accepted, completed, declined). */
async function PatientOrders({ discipline, patientId, filters }: { discipline: Discipline; patientId: string; filters: { ordered: string; payment: string[] } }) {
  const t = await getTranslations("laboratory.patients");
  return (
    <LabGate>
      {async () => {
        const result = await loadForPage(() => getPatientDeskController(discipline, patientId, filters));
        if (result.error) return <FormServerError error={result.error} />;
        const { patient, orders } = result.data;
        return (
          <div className="flex flex-col gap-6">
            <header className="flex flex-col gap-2">
              <Link href={laboratoryPaths.list(discipline)} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
                <ArrowLeftIcon className="size-4" aria-hidden="true" />
                {t("back")}
              </Link>
              <h1 className="text-2xl font-semibold">{patient.name}</h1>
              <p className="text-sm text-muted-foreground">
                {[patient.identifier, patient.gender ? humanizeCode(patient.gender) : "", patient.age ? t("years", { age: patient.age }) : ""].filter(Boolean).join(" · ")}
              </p>
            </header>
            <OrdersList orders={orders} respond={respondToOrderAction} hidePatient discipline={discipline} dateFilter />
          </div>
        );
      }}
    </LabGate>
  );
}
