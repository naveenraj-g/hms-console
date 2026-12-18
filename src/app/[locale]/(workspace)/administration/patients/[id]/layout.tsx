import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { PatientHeader } from "@/modules/patients/client/patients/patient-header";
import { ageInYears, patientDisplayName } from "@/modules/patients/entities/patient";
import { getPatientController } from "@/modules/patients/server/interface-adapters/patients";
import { FormServerError } from "@/modules/shared/client/forms";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = LayoutProps<"/[locale]/administration/patients/[id]">;

/**
 * One patient in administration: the front office's header with the overview and edit tabs. Past records stay
 * with the front desk.
 */
export default function PatientLayout({ children, params }: Props) {
  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <Suspense fallback={<Skeleton className="h-28 w-full" />}>
        <Header params={params} />
      </Suspense>
      {children}
    </div>
  );
}

async function Header({ params }: { params: Props["params"] }) {
  const { id } = await params;
  // The id comes from the URL (untrusted): anything that cannot be a FHIR id is simply not found.
  if (!/^[A-Za-z0-9\-.]{1,64}$/.test(id)) notFound();

  await requirePermission("administration-patients:read");
  const result = await loadForPage(() => getPatientController(id));
  if (result.error) return <FormServerError error={result.error} />;

  const permissions = (await getRequestIamContext())?.permissions ?? [];
  const patient = result.data;
  return (
    <PatientHeader
      id={patient.id}
      name={patientDisplayName(patient)}
      identifier={patient.identifiers.find((item) => item.value)?.value ?? ""}
      gender={patient.gender}
      birthDate={patient.birthDate}
      age={String(ageInYears(patient.birthDate, new Date()) ?? "")}
      phone={patient.telecoms.find((point) => point.system === "phone")?.value ?? ""}
      active={patient.active}
      deceased={patient.deceased}
      area="administration"
      canViewRecords={false}
      canEdit={permissions.includes("patient:update")}
    />
  );
}
