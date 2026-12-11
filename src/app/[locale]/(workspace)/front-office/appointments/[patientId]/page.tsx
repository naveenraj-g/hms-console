import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { CalendarPlusIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { isPatientId } from "@/modules/patients/entities/paths";
import { getPatientController } from "@/modules/patients/server/interface-adapters/patients";
import { PatientAppointments } from "@/modules/scheduling/client/appointments/patient-appointments";
import { appointmentPaths } from "@/modules/scheduling/entities/paths";
import { appointmentsQueryConfig, parseScope } from "@/modules/scheduling/entities/appointment";
import { changeAppointmentAction } from "@/modules/scheduling/server/actions/appointments";
import { listAppointmentsController } from "@/modules/scheduling/server/interface-adapters/appointments";
import { FormServerError } from "@/modules/shared/client/forms";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/front-office/appointments/[patientId]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("scheduling.appointments.list");
  return { title: t("meta.title") };
}

export default async function PatientAppointmentsPage({ params, searchParams }: Props) {
  const t = await getTranslations("scheduling.appointments.list");

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
        <Suspense>
          <BookLink params={params} label={t("book")} />
        </Suspense>
      </div>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Content params={params} searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function BookLink({ params, label }: { params: Props["params"]; label: string }) {
  const { patientId } = await params;
  if (!isPatientId(patientId)) return null;
  return (
    <Link href={appointmentPaths.book(patientId)} className={cn(buttonVariants())}>
      <CalendarPlusIcon className="size-4" aria-hidden="true" />
      {label}
    </Link>
  );
}

async function Content({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { patientId } = await params;
  if (!isPatientId(patientId)) notFound();
  await requirePermission("front-office-appointments:read");

  // The patient must exist (and be readable by this user); then their appointments are read from the FHIR server.
  const patient = await loadForPage(() => getPatientController(patientId));
  if (patient.error) return <FormServerError error={patient.error} />;
  const search = await searchParams;
  const query = parseTableQuery(search, appointmentsQueryConfig);
  const scope = parseScope(search);
  const result = await loadForPage(() => listAppointmentsController(query, patientId, scope));
  if (result.error) return <FormServerError error={result.error} />;

  return <PatientAppointments patientId={patientId} scope={scope} counts={result.data.counts} appointments={result.data.appointments} rowCount={result.data.rowCount} now={new Date().toISOString()} action={changeAppointmentAction} />;
}
