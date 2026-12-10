import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarPlusIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { PatientAppointments } from "@/modules/scheduling/client/appointments/patient-appointments";
import { appointmentPaths } from "@/modules/scheduling/entities/paths";
import { changeAppointmentAction } from "@/modules/scheduling/server/actions/appointments";
import { listAppointmentsController } from "@/modules/scheduling/server/interface-adapters/appointments";
import { FormServerError } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("scheduling.appointments.list");
  return { title: t("meta.title") };
}

/** The newest appointments, read from the FHIR server. A new one starts from Book appointment, which asks for the patient. */
export default async function AppointmentsPage() {
  const t = await getTranslations("scheduling.appointments.list");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Link href={appointmentPaths.choose} className={cn(buttonVariants())}>
          <CalendarPlusIcon className="size-4" aria-hidden="true" />
          {t("book")}
        </Link>
      </header>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  await requirePermission("front-office-appointments:read");

  const result = await loadForPage(() => listAppointmentsController());
  if (result.error) return <FormServerError error={result.error} />;

  return <PatientAppointments appointments={result.data} now={new Date().toISOString()} action={changeAppointmentAction} />;
}
