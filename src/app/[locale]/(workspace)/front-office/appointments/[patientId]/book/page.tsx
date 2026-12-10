import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { patientDisplayName } from "@/modules/patients/entities/patient";
import { isPatientId } from "@/modules/patients/entities/paths";
import { getPatientController } from "@/modules/patients/server/interface-adapters/patients";
import { WalkInBooking } from "@/modules/scheduling/client/appointments/walk-in-booking";
import { appointmentPaths } from "@/modules/scheduling/entities/paths";
import { bookWalkInAction } from "@/modules/scheduling/server/actions/appointments";
import { listDoctorsController } from "@/modules/scheduling/server/interface-adapters/appointments";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/front-office/appointments/[patientId]/book">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("scheduling.appointments.book");
  return { title: t("meta.title") };
}

/**
 * Walk-in booking: no schedule and no slots. The backup with days and times is the sibling route `scheduled` (not
 * linked from anywhere).
 */
export default async function BookAppointmentPage({ params }: Props) {
  const t = await getTranslations("scheduling.appointments.book");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{t("walkIn.title")}</h2>
          <p className="text-sm text-muted-foreground">{t("walkIn.intro")}</p>
        </div>
        <Link href={appointmentPaths.list} className={cn(buttonVariants({ variant: "outline" }))}>
          {t("cancel")}
        </Link>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content params={params} />
      </Suspense>
    </section>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { patientId } = await params;
  if (!isPatientId(patientId)) notFound();
  await requirePermission("front-office-appointments:read");

  const result = await loadForPage(() => getPatientController(patientId));
  if (result.error) return <FormServerError error={result.error} />;

  // The doctors are the practitioner roles of this organisation, read from the FHIR server.
  const doctors = await loadForPage(() => listDoctorsController());
  if (doctors.error) return <FormServerError error={doctors.error} />;

  return (
    <FreshOnNavigation resetKey={patientId}>
      <WalkInBooking patient={{ id: patientId, name: patientDisplayName(result.data) }} doctors={doctors.data} action={bookWalkInAction} />
    </FreshOnNavigation>
  );
}
