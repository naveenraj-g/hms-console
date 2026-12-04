import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { PatientPicker } from "@/modules/patients/client/medical-records/forms/patient-picker";
import { UploadMedicalRecords } from "@/modules/patients/client/medical-records/forms/upload-medical-records-form";
import { patientDisplayName } from "@/modules/patients/entities/patient";
import { patientPaths } from "@/modules/patients/entities/paths";
import { uploadMedicalRecordsAction } from "@/modules/patients/server/actions/medical-records";
import { getPatientController } from "@/modules/patients/server/interface-adapters/patients";
import { FormServerError } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { fileNestBrowserConfig } from "@/modules/shared/server/filenest";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/front-office/medical-records/upload">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.medicalRecords.upload");
  return { title: t("meta.title") };
}

/** Upload records for any patient: first choose the patient (or arrive with `?patient=Patient/12`), then add the files. */
export default async function UploadMedicalRecordsPage({ searchParams }: Props) {
  const t = await getTranslations("patients.medicalRecords.upload");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-72 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("document_reference:create");
  const t = await getTranslations("patients.medicalRecords.upload");

  const raw = (await searchParams).patient;
  const reference = typeof raw === "string" ? raw : "";
  // Only a link to a patient is accepted: the value comes from the URL.
  const match = /^Patient\/([A-Za-z0-9\-.]{1,64})$/.exec(reference);
  if (!match) return <PatientPicker />;

  const id = match[1];
  const result = await loadForPage(() => getPatientController(id));
  if (result.error) return <FormServerError error={result.error} />;

  let fileConfig: ReturnType<typeof fileNestBrowserConfig> | null = null;
  try {
    fileConfig = fileNestBrowserConfig();
  } catch {
    // File storage is not set up (see .env.example).
  }
  if (!fileConfig) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {t("notConfigured")}
      </p>
    );
  }

  const name = patientDisplayName(result.data);
  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm">
        {t("patient.for")} <span className="font-medium">{name}</span>
      </p>
      <UploadMedicalRecords patient={{ id, name }} fileConfig={fileConfig} uploadAction={uploadMedicalRecordsAction} doneHref={patientPaths.records(id)} />
    </div>
  );
}
