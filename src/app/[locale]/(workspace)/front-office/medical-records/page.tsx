import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { MedicalRecordsTable } from "@/modules/patients/client/medical-records/tables/medical-records-table";
import { documentReferencesQueryConfig } from "@/modules/patients/entities/document-reference";
import { medicalRecordPaths } from "@/modules/patients/entities/paths";
import { deleteDocumentReferenceAction } from "@/modules/patients/server/actions/document-references";
import { listDocumentReferencesController } from "@/modules/patients/server/interface-adapters/document-references";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/front-office/medical-records">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.medicalRecords");
  return { title: t("meta.title") };
}

/** Every medical record on file, newest first; upload goes through a patient. */
export default async function MedicalRecordsPage({ searchParams }: Props) {
  const t = await getTranslations("patients.medicalRecords");

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <UploadLink label={t("uploadAction")} />
        </Suspense>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={6} rows={10} />}>
        <RecordsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function UploadLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("document_reference:create")) return null;
  return (
    <Link href={medicalRecordPaths.upload()} className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function RecordsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  const { iam } = await requirePermission("front-office-medical-records:read");

  const query = parseTableQuery(await searchParams, documentReferencesQueryConfig);
  const result = await loadForPage(() => listDocumentReferencesController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <MedicalRecordsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteDocumentReferenceAction}
      canDelete={iam.permissions.includes("document_reference:delete")}
      showPatient
    />
  );
}
