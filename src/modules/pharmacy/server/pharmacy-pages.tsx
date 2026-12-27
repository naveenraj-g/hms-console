import "server-only";

import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { PatientsTable } from "../client/patients-table";
import { PrescriptionsList } from "../client/prescriptions-list";
import { readListFilter, readRangeFilter } from "@/modules/shared/entities/table/url-filters";
import { DECISION_FILTERS, PAYMENT_FILTER_STATES, filterPrescriptions, pharmacyPaths } from "../entities/pharmacy";
import { pharmacyPatientsQueryConfig } from "../entities/pharmacy-patient";
import { dispensePrescriptionAction, preparePrescriptionAction } from "./actions/prescriptions";
import { getPatientPrescriptionsController } from "./interface-adapters/prescriptions";
import { listPharmacyPatientsController } from "./interface-adapters/patients";
import { PharmacyGate } from "./pharmacy-gate";

const PERMISSION = "pharmacy-patients:read";
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The pharmacy's patient list. */
export async function PharmacyListPage({ searchParams }: { searchParams: SearchParams }) {
  const t = await getTranslations("pharmacy.list");
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<DataTableSkeleton columns={5} rows={8} />}>
        <List searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ searchParams }: { searchParams: SearchParams }) {
  await requirePermission(PERMISSION);
  const query = parseTableQuery(await searchParams, pharmacyPatientsQueryConfig);
  return (
    <PharmacyGate>
      {async () => {
        const result = await loadForPage(() => listPharmacyPatientsController(query));
        if (result.error) return <FormServerError error={result.error} />;
        return <PatientsTable rows={result.data.rows} rowCount={result.data.rowCount} />;
      }}
    </PharmacyGate>
  );
}

/** One patient: their prescriptions, whether each is paid, and handing them over. */
export function PharmacyPatientPage({ params, searchParams }: { params: Promise<{ patientId: string }>; searchParams: SearchParams }) {
  return (
    <div className="mx-auto w-full max-w-7xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <PatientPrescriptionsPage params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PatientPrescriptionsPage({ params, searchParams }: { params: Promise<{ patientId: string }>; searchParams: SearchParams }) {
  const { patientId } = await params;
  await requirePermission(PERMISSION);
  // The filters are in the address; the server applies them before it sends the rows.
  const query = await searchParams;
  const filters = {
    payment: readListFilter(query, "payment", PAYMENT_FILTER_STATES),
    decision: readListFilter(query, "decision", DECISION_FILTERS),
    prescribed: readRangeFilter(query, "prescribed"),
  };
  const t = await getTranslations("pharmacy.prescriptions");
  return (
    <PharmacyGate>
      {async () => {
        const result = await loadForPage(() => getPatientPrescriptionsController(patientId));
        if (result.error) return <FormServerError error={result.error} />;
        const { patient } = result.data;
        const prescriptions = filterPrescriptions(result.data.prescriptions, filters);
        return (
          <div className="flex flex-col gap-6">
            <header className="flex flex-col gap-2">
              <Link href={pharmacyPaths.list} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
                <ArrowLeftIcon className="size-4" aria-hidden="true" />
                {t("back")}
              </Link>
              <h1 className="text-2xl font-semibold">{patient.name}</h1>
              <p className="text-sm text-muted-foreground">
                {[patient.identifier, patient.gender ? humanizeCode(patient.gender) : "", patient.age ? t("years", { age: patient.age }) : ""].filter(Boolean).join(" · ")}
              </p>
            </header>
            <PrescriptionsList
              patientId={patient.id}
              patient={{ name: patient.name, details: [patient.identifier, patient.gender ? humanizeCode(patient.gender) : "", patient.age ? t("years", { age: patient.age }) : ""].filter(Boolean).join(" · ") }}
              prescriptions={prescriptions} actions={{ dispense: dispensePrescriptionAction, prepare: preparePrescriptionAction }} />
          </div>
        );
      }}
    </PharmacyGate>
  );
}
