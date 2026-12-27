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
import { readListFilter, readRangeFilter } from "@/modules/shared/entities/table/url-filters";
import { BILLING_MENU_KEY, BILLING_SOON, BILL_STATES, INVOICE_STATUSES, billingPaths, filterBilling, type BillingKind, type BillingSoonArea } from "../entities/billing";
import { billingPatientsQueryConfig } from "../entities/billing-patient";
import { addMedicinesToBillAction, addToBillAction, generateInvoiceAction, markPaidAction, removeChargeAction, setPriceAction } from "./actions/billing";
import { BillingGate } from "./billing-gate";
import { getPatientBillingController } from "./interface-adapters/billing";
import { listBillingPatientsController } from "./interface-adapters/patients";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

/** One billing desk's patient list (tests and scans, or medicines). */
export async function BillingListPage({ kind, searchParams }: { kind: BillingKind; searchParams: SearchParams }) {
  const t = await getTranslations(`billing.list.${kind}`);
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<DataTableSkeleton columns={5} rows={8} />}>
        <List kind={kind} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function List({ kind, searchParams }: { kind: BillingKind; searchParams: SearchParams }) {
  await requirePermission(BILLING_MENU_KEY[kind]);
  const query = parseTableQuery(await searchParams, billingPatientsQueryConfig);
  return (
    <BillingGate>
      {async () => {
        const result = await loadForPage(() => listBillingPatientsController(query));
        if (result.error) return <FormServerError error={result.error} />;
        return <BillingPatientsTable kind={kind} rows={result.data.rows} rowCount={result.data.rowCount} />;
      }}
    </BillingGate>
  );
}

/** One patient at one desk: what to charge, the bill being made and the invoices. */
export function BillingPatientPage({ kind, params, searchParams }: { kind: BillingKind; params: Promise<{ patientId: string }>; searchParams: SearchParams }) {
  return (
    <div className="mx-auto w-full max-w-7xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <PatientBillingPage kind={kind} params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PatientBillingPage({ kind, params, searchParams }: { kind: BillingKind; params: Promise<{ patientId: string }>; searchParams: SearchParams }) {
  const { patientId } = await params;
  await requirePermission(BILLING_MENU_KEY[kind]);
  // The filters of every tab are in the address; the server applies them before it sends the rows.
  const query = await searchParams;
  const filters = {
    orderState: readListFilter(query, "orderState", BILL_STATES),
    orderDate: readRangeFilter(query, "orderDate"),
    medState: readListFilter(query, "medState", BILL_STATES),
    medDate: readRangeFilter(query, "medDate"),
    chargeDate: readRangeFilter(query, "chargeDate"),
    invoiceStatus: readListFilter(query, "invoiceStatus", INVOICE_STATUSES),
    invoiceDate: readRangeFilter(query, "invoiceDate"),
  };
  const t = await getTranslations("billing.bill");
  return (
    <BillingGate>
      {async () => {
        const result = await loadForPage(() => getPatientBillingController(patientId));
        if (result.error) return <FormServerError error={result.error} />;
        const { patient } = result.data;
        const billing = filterBilling(result.data.billing, filters);
        return (
          <div className="flex flex-col gap-6">
            <header className="flex flex-col gap-2">
              <Link href={billingPaths.list(kind)} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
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
              kind={kind}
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

/** A desk that is not built yet (consultation, discharge, advance payment): its menu item and page exist, the page says so. */
export function BillingSoonPage({ area }: { area: BillingSoonArea }) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <SoonContent area={area} />
      </Suspense>
    </div>
  );
}

async function SoonContent({ area }: { area: BillingSoonArea }) {
  await requirePermission(BILLING_SOON[area].menuKey);
  const t = await getTranslations(`billing.soon.${area}`);
  const common = await getTranslations("billing.soon");
  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{common("notBuilt")}</p>
    </>
  );
}
