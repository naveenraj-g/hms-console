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
import { PatientBilling } from "../client/patient-billing";
import { BillingPatientsTable } from "../client/patients-table";
import { billingPaths } from "../entities/billing";
import { billingPatientsQueryConfig } from "../entities/billing-patient";
import { addMedicinesToBillAction, addToBillAction, generateInvoiceAction, markPaidAction, removeChargeAction, setPriceAction } from "./actions/billing";
import { BillingGate } from "./billing-gate";
import { getPatientBillingController } from "./interface-adapters/billing";
import { listBillingPatientsController } from "./interface-adapters/patients";

const PERMISSION = "billing-patients:read";
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** The billing desk's patient list. */
export async function BillingListPage({ searchParams }: { searchParams: SearchParams }) {
  const t = await getTranslations("billing.list");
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
  const query = parseTableQuery(await searchParams, billingPatientsQueryConfig);
  return (
    <BillingGate>
      {async () => {
        const result = await loadForPage(() => listBillingPatientsController(query));
        if (result.error) return <FormServerError error={result.error} />;
        return <BillingPatientsTable rows={result.data.rows} rowCount={result.data.rowCount} />;
      }}
    </BillingGate>
  );
}

/** One patient: their orders to charge, the bill being made and the invoices. */
export function BillingPatientPage({ params }: { params: Promise<{ patientId: string }> }) {
  return (
    <div className="mx-auto w-full max-w-7xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <PatientBillingPage params={params} />
      </Suspense>
    </div>
  );
}

async function PatientBillingPage({ params }: { params: Promise<{ patientId: string }> }) {
  const { patientId } = await params;
  await requirePermission(PERMISSION);
  const t = await getTranslations("billing.bill");
  return (
    <BillingGate>
      {async () => {
        const result = await loadForPage(() => getPatientBillingController(patientId));
        if (result.error) return <FormServerError error={result.error} />;
        const { patient, billing } = result.data;
        return (
          <div className="flex flex-col gap-6">
            <header className="flex flex-col gap-2">
              <Link href={billingPaths.list} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
                <ArrowLeftIcon className="size-4" aria-hidden="true" />
                {t("back")}
              </Link>
              <h1 className="text-2xl font-semibold">{patient.name}</h1>
              <p className="text-sm text-muted-foreground">
                {[patient.identifier, patient.gender ? humanizeCode(patient.gender) : "", patient.age ? t("years", { age: patient.age }) : ""].filter(Boolean).join(" · ")}
              </p>
            </header>
            <PatientBilling
              patientId={patient.id}
              patient={{ name: patient.name, identifier: patient.identifier ?? "", gender: patient.gender ?? "", age: patient.age ?? "" }}
              data={billing}
              actions={{ addToBill: addToBillAction, addMedicinesToBill: addMedicinesToBillAction, setPrice: setPriceAction, removeCharge: removeChargeAction, generateInvoice: generateInvoiceAction, markPaid: markPaidAction }}
            />
          </div>
        );
      }}
    </BillingGate>
  );
}
