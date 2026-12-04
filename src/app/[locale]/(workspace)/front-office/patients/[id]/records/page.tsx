import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { MedicalRecordsTable } from "@/modules/patients/client/medical-records/tables/medical-records-table";
import { UploadMedicalRecords } from "@/modules/patients/client/medical-records/forms/upload-medical-records-form";
import { documentReferencesQueryConfig } from "@/modules/patients/entities/document-reference";
import { patientDisplayName } from "@/modules/patients/entities/patient";
import { uploadMedicalRecordsAction } from "@/modules/patients/server/actions/medical-records";
import { deleteDocumentReferenceAction } from "@/modules/patients/server/actions/document-references";
import { listDocumentReferencesController } from "@/modules/patients/server/interface-adapters/document-references";
import { getPatientController } from "@/modules/patients/server/interface-adapters/patients";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { fileNestBrowserConfig } from "@/modules/shared/server/filenest";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/front-office/patients/[id]/records">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.patients.workspace");
  return { title: t("meta.records") };
}

/** One patient's past medical records: upload new ones (if allowed), and the list of what is on file. */
export default async function PatientRecordsPage({ params, searchParams }: Props) {
  const t = await getTranslations("patients.medicalRecords");

  return (
    <div className="flex flex-col gap-8">
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <Upload params={params} />
      </Suspense>
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">{t("onFile")}</h2>
        <Suspense fallback={<DataTableSkeleton columns={5} rows={5} />}>
          <Records params={params} searchParams={searchParams} />
        </Suspense>
      </section>
    </div>
  );
}

const validId = (id: string) => /^[A-Za-z0-9\-.]{1,64}$/.test(id);

async function Upload({ params }: { params: Props["params"] }) {
  const { id } = await params;
  if (!validId(id)) notFound();
  const { iam } = await requirePermission("document_reference:read");
  // The upload panel is for people who may add records; everyone else just sees the list.
  if (!iam.permissions.includes("document_reference:create")) return null;

  const t = await getTranslations("patients.medicalRecords.upload");
  const result = await loadForPage(() => getPatientController(id));
  if (result.error) return null;

  let fileConfig: ReturnType<typeof fileNestBrowserConfig> | null = null;
  try {
    fileConfig = fileNestBrowserConfig();
  } catch {
    // File storage is not set up (see .env.example): say so instead of showing a broken uploader.
  }

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      {fileConfig ? (
        <UploadMedicalRecords patient={{ id, name: patientDisplayName(result.data) }} fileConfig={fileConfig} uploadAction={uploadMedicalRecordsAction} />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          {t("notConfigured")}
        </p>
      )}
    </section>
  );
}

async function Records({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { id } = await params;
  if (!validId(id)) notFound();
  const { iam } = await requirePermission("document_reference:read");

  const parsed = parseTableQuery(await searchParams, documentReferencesQueryConfig);
  // Only this patient's records: set here, after the URL was read, so the URL cannot widen it.
  const query = { ...parsed, filters: { ...parsed.filters, patient: [`Patient/${id}`] } };
  const result = await loadForPage(() => listDocumentReferencesController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <MedicalRecordsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteDocumentReferenceAction}
      canDelete={iam.permissions.includes("document_reference:delete")}
      showPatient={false}
    />
  );
}
