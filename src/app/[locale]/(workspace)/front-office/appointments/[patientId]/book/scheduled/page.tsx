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
import { BookingWorkspace } from "@/modules/scheduling/client/appointments/booking-workspace";
import { appointmentPaths } from "@/modules/scheduling/entities/paths";
import { getBookingDirectory } from "@/modules/scheduling/server/mock/booking-directory";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/front-office/appointments/[patientId]/book/scheduled">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("scheduling.appointments.book");
  return { title: t("meta.title") };
}

export default async function BookAppointmentPage({ params }: Props) {
  const t = await getTranslations("scheduling.appointments.book");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold">{t("title")}</h2>
          <p className="text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <BackLink params={params} label={t("cancel")} />
        </Suspense>
      </div>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content params={params} />
      </Suspense>
    </section>
  );
}

async function BackLink({ params, label }: { params: Props["params"]; label: string }) {
  const { patientId } = await params;
  if (!isPatientId(patientId)) return null;
  return (
    <Link href={appointmentPaths.patient(patientId)} className={cn(buttonVariants({ variant: "outline" }))}>
      {label}
    </Link>
  );
}

async function Content({ params }: { params: Props["params"] }) {
  const { patientId } = await params;
  if (!isPatientId(patientId)) notFound();
  await requirePermission("front-office-appointments:read");

  const result = await loadForPage(() => getPatientController(patientId));
  if (result.error) return <FormServerError error={result.error} />;

  const { today, dates, doctors } = getBookingDirectory();
  return (
    // A new visit starts with nothing selected.
    <FreshOnNavigation resetKey={patientId}>
      <BookingWorkspace patient={{ id: patientId, name: patientDisplayName(result.data) }} today={today} dates={dates} doctors={doctors} />
    </FreshOnNavigation>
  );
}
