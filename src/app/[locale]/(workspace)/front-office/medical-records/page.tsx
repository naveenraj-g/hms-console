import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { PatientLookupTable } from "@/modules/patients/client/patients/tables/patient-lookup-table";
import { patientsQueryConfig } from "@/modules/patients/entities/patient";
import { medicalRecordPaths } from "@/modules/patients/entities/paths";
import { listPatientsController } from "@/modules/patients/server/interface-adapters/patients";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/front-office/medical-records">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.medicalRecords");
  return { title: t("meta.title") };
}

/** Medical records start with a patient: find one, then open their records. */
export default async function MedicalRecordsPage({ searchParams }: Props) {
  const t = await getTranslations("patients.medicalRecords");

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
  const { iam } = await requirePermission("front-office-medical-records:read");

  const query = parseTableQuery(await searchParams, patientsQueryConfig);
  const result = await loadForPage(() => listPatientsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return <PatientLookupTable rows={result.data.rows} rowCount={result.data.rowCount} basePath={medicalRecordPaths.list} purpose="records" canAdd={iam.permissions.includes("document_reference:create")} />;
}
