import { Suspense } from "react";
import { BackLink } from "@/modules/shared/client/navigation/back-link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { isPatientId } from "@/modules/patients/entities/paths";
import { PatientSummary } from "@/modules/patients/server/patient-summary";
import { appointmentPaths } from "@/modules/scheduling/entities/paths";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

type Props = LayoutProps<"/[locale]/front-office/appointments/[patientId]">;

/** One patient's appointments: who the patient is stays on screen, over the list and while booking. */
export default async function PatientAppointmentsLayout({ children, params }: Props) {
  const t = await getTranslations("scheduling.appointments.list");

  return (
    <div className="flex w-full flex-col gap-4 p-6">
      {/* One line, so the doctors and times get the height. */}
      <header className="flex items-center gap-3 border-b pb-3">
        <BackLink fallbackHref={appointmentPaths.list} label={t("back")} />
        <Suspense fallback={<Skeleton className="h-7 w-96 max-w-full" />}>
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
  await requirePermission("front-office-appointments:read");
  return <PatientSummary id={patientId} compact />;
}
