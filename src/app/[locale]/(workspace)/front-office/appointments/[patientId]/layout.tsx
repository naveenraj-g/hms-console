import { Suspense } from "react";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { isPatientId } from "@/modules/patients/entities/paths";
import { PatientSummary } from "@/modules/patients/server/patient-summary";
import { appointmentPaths } from "@/modules/scheduling/entities/paths";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

type Props = LayoutProps<"/[locale]/front-office/appointments/[patientId]">;

/** One patient's appointments: who the patient is stays on screen, over the list and while booking. */
export default async function PatientAppointmentsLayout({ children, params }: Props) {
  const t = await getTranslations("scheduling.appointments.list");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 p-6">
      {/* One line, so the doctors and times get the height. */}
      <header className="flex items-center gap-3 border-b pb-3">
        <Link href={appointmentPaths.list} aria-label={t("back")} title={t("back")} className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}>
          <ArrowLeftIcon aria-hidden="true" />
        </Link>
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
