import type { Metadata } from "next";
import { Suspense } from "react";
import { CalendarPlusIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { patientsQueryConfig } from "@/modules/patients/entities/patient";
import { listPatientsController } from "@/modules/patients/server/interface-adapters/patients";
import { PatientAppointments } from "@/modules/scheduling/client/appointments/patient-appointments";
import { appointmentPaths } from "@/modules/scheduling/entities/paths";
import { getBookingDirectory, getSampleAppointments } from "@/modules/scheduling/server/mock/booking-directory";
import { FormServerError } from "@/modules/shared/client/forms";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("scheduling.appointments.list");
  return { title: t("meta.title") };
}

/** Every appointment, soonest first. A new one starts from Book appointment, which asks for the patient. */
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

  // Demo: the earlier visits are invented for the patients on the first page of the patient list; new bookings come from the browser.
  const result = await loadForPage(() => listPatientsController(parseTableQuery({}, patientsQueryConfig)));
  if (result.error) return <FormServerError error={result.error} />;

  const samples = result.data.rows.flatMap((row) => getSampleAppointments({ id: row.id, name: row.name }));
  return <PatientAppointments samples={samples} doctors={getBookingDirectory().doctors} now={new Date().toISOString()} />;
}
