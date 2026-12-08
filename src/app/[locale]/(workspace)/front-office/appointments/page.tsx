import type { Metadata } from "next";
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

type Props = PageProps<"/[locale]/front-office/appointments">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("scheduling.appointments.list");
  return { title: t("meta.title") };
}

/** Appointments start with a patient: find one, then see or book their appointments. */
export default async function AppointmentsPage({ searchParams }: Props) {
  const t = await getTranslations("scheduling.appointments.list");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
        <PatientsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function PatientsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("front-office-appointments:read");

  const query = parseTableQuery(await searchParams, patientsQueryConfig);
  const result = await loadForPage(() => listPatientsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return <PatientLookupTable rows={result.data.rows} rowCount={result.data.rowCount} basePath={appointmentPaths.list} purpose="appointments" canAdd />;
}
