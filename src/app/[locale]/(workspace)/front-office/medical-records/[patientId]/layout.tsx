import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { PatientIdentity } from "@/modules/patients/client/patients/patient-identity";
import { patientDisplayName } from "@/modules/patients/entities/patient";
import { isPatientId, medicalRecordPaths } from "@/modules/patients/entities/paths";
import { getPatientController } from "@/modules/patients/server/interface-adapters/patients";
import { FormServerError } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = LayoutProps<"/[locale]/front-office/medical-records/[patientId]">;

/** One patient's medical records: who the patient is stays on screen, over the list and over the upload page. */
export default async function PatientMedicalRecordsLayout({ children, params }: Props) {
  const t = await getTranslations("patients.medicalRecords");

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-4 border-b pb-4">
        <Link href={medicalRecordPaths.list} className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground underline-offset-4 hover:underline">
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          {t("back")}
        </Link>
        <Suspense fallback={<Skeleton className="h-14 w-72" />}>
          <Identity params={params} />
        </Suspense>
      </header>
      {children}
    </div>
  );
}

async function Identity({ params }: { params: Props["params"] }) {
  const { patientId } = await params;
  if (!isPatientId(patientId)) notFound();

  await requirePermission("front-office-medical-records:read");
  const result = await loadForPage(() => getPatientController(patientId));
  if (result.error) return <FormServerError error={result.error} />;

  const patient = result.data;
  return (
    <PatientIdentity
      name={patientDisplayName(patient)}
      identifier={patient.identifiers.find((item) => item.value)?.value ?? ""}
      gender={patient.gender}
      birthDate={patient.birthDate}
      phone={patient.telecoms.find((point) => point.system === "phone")?.value ?? ""}
      active={patient.active}
      deceased={patient.deceased}
    />
  );
}
