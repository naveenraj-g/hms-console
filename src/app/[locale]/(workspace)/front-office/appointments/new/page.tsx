import type { Metadata } from "next";
import { BackLink } from "@/modules/shared/client/navigation/back-link";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { PatientLookupTable } from "@/modules/patients/client/patients/tables/patient-lookup-table";
import { patientsQueryConfig } from "@/modules/patients/entities/patient";
import { listPatientsController } from "@/modules/patients/server/interface-adapters/patients";
import { appointmentPaths } from "@/modules/scheduling/entities/paths";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/front-office/appointments/new">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("scheduling.appointments.list");
  return { title: t("meta.title") };
}

/** Booking starts with the patient: choose one, and the booking screen opens for them. */
export default async function ChoosePatientPage({ searchParams }: Props) {
  const t = await getTranslations("scheduling.appointments.list");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex items-start gap-3">
        <BackLink fallbackHref={appointmentPaths.list} label={t("back")} className="mt-1" />
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("choose.title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("choose.intro")}</p>
        </div>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
        <Patients searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Patients({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("front-office-appointments:read");

  const query = parseTableQuery(await searchParams, patientsQueryConfig);
  const result = await loadForPage(() => listPatientsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return <PatientLookupTable rows={result.data.rows} rowCount={result.data.rowCount} basePath={appointmentPaths.list} purpose="appointments" canAdd choose />;
}
