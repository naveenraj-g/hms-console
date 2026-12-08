import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { UploadIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { MedicalRecordsTable } from "@/modules/patients/client/medical-records/tables/medical-records-table";
import { documentReferencesQueryConfig } from "@/modules/patients/entities/document-reference";
import { isPatientId, medicalRecordPaths } from "@/modules/patients/entities/paths";
import { deleteDocumentReferenceAction } from "@/modules/patients/server/actions/document-references";
import { listDocumentReferencesController } from "@/modules/patients/server/interface-adapters/document-references";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/front-office/medical-records/[patientId]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.medicalRecords");
  return { title: t("meta.title") };
}

/** What is on file for one patient, and the way to add more. */
export default async function PatientMedicalRecordsPage({ params, searchParams }: Props) {
  const t = await getTranslations("patients.medicalRecords");

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{t("onFile")}</h2>
        <Suspense>
          <UploadLink params={params} label={t("uploadAction")} />
        </Suspense>
      </div>
      <Suspense fallback={<DataTableSkeleton columns={5} rows={5} />}>
        <Records params={params} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

/** The button shows only to people who may add records (the upload page and action check again). */
async function UploadLink({ params, label }: { params: Props["params"]; label: string }) {
  const { patientId } = await params;
  const iam = await getRequestIamContext();
  if (!isPatientId(patientId) || !iam?.permissions.includes("document_reference:create")) return null;
  return (
    <Link href={medicalRecordPaths.upload(patientId)} className={cn(buttonVariants())}>
      <UploadIcon className="size-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

async function Records({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { patientId } = await params;
  if (!isPatientId(patientId)) notFound();
  const { iam } = await requirePermission("document_reference:read");

  const parsed = parseTableQuery(await searchParams, documentReferencesQueryConfig);
  // Only this patient's records: set here, after the URL was read, so the URL cannot widen it.
  const query = { ...parsed, filters: { ...parsed.filters, patient: [`Patient/${patientId}`] } };
  const result = await loadForPage(() => listDocumentReferencesController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <MedicalRecordsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteDocumentReferenceAction}
      canDelete={iam.permissions.includes("document_reference:delete")}
    />
  );
}
