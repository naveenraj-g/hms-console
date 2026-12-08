import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { UploadMedicalRecords } from "@/modules/patients/client/medical-records/forms/upload-medical-records-form";
import { patientDisplayName } from "@/modules/patients/entities/patient";
import { isPatientId, medicalRecordPaths } from "@/modules/patients/entities/paths";
import { uploadMedicalRecordsAction } from "@/modules/patients/server/actions/medical-records";
import { getPatientController } from "@/modules/patients/server/interface-adapters/patients";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";
import { fileNestBrowserConfig } from "@/modules/shared/server/filenest";

type Props = PageProps<"/[locale]/front-office/medical-records/[patientId]/upload">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.medicalRecords.upload");
  return { title: t("meta.title") };
}

/** Add files to one patient's records. The patient is the one in the address, shown above by the layout. */
export default async function UploadMedicalRecordsPage({ params }: Props) {
  const t = await getTranslations("patients.medicalRecords.upload");

  return (
    <section className="flex w-full max-w-4xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </div>
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <Content params={params} />
      </Suspense>
    </section>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { patientId } = await params;
  if (!isPatientId(patientId)) notFound();
  await requirePermission("document_reference:create");
  const t = await getTranslations("patients.medicalRecords.upload");

  const result = await loadForPage(() => getPatientController(patientId));
  if (result.error) return <FormServerError error={result.error} />;

  let fileConfig: ReturnType<typeof fileNestBrowserConfig> | null = null;
  try {
    fileConfig = fileNestBrowserConfig();
  } catch {
    // File storage is not set up (see .env.example): say so instead of showing a broken uploader.
  }
  if (!fileConfig) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {t("notConfigured")}
      </p>
    );
  }

  return (
    // A new visit starts empty: Next keeps pages you leave, with their chosen files, until told otherwise.
    <FreshOnNavigation resetKey={patientId}>
      <UploadMedicalRecords
        patient={{ id: patientId, name: patientDisplayName(result.data) }}
        fileConfig={fileConfig}
        uploadAction={uploadMedicalRecordsAction}
        doneHref={medicalRecordPaths.patient(patientId)}
      />
    </FreshOnNavigation>
  );
}
