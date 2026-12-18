import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { PatientsTable } from "@/modules/patients/client/patients/tables/patients-table";
import { patientsQueryConfig } from "@/modules/patients/entities/patient";
import { patientPathsIn } from "@/modules/patients/entities/paths";
import { deletePatientAction, linkPatientUserAction, unlinkPatientUserAction } from "@/modules/patients/server/actions/patients";
import { listPatientsController } from "@/modules/patients/server/interface-adapters/patients";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/patients">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.patients");
  return { title: t("meta.title") };
}

export default async function PatientsPage({ searchParams }: Props) {
  const t = await getTranslations("patients.patients");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("adminIntro")}</p>
        </div>
        <Suspense>
          <NewPatientLink label={t("new")} />
        </Suspense>
      </header>

      {/* Reading the request (session, IAM, search params) is request-time work: it streams inside Suspense. */}
      <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
        <PatientsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may register patients (the action checks again). */
async function NewPatientLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("patient:create")) return null;
  return (
    <Link href={patientPathsIn.administration.create} className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function PatientsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  // Page access is its menu permission; the data itself is checked by the gateway from the user's token.
  const { iam } = await requirePermission("administration-patients:read");

  const query = parseTableQuery(await searchParams, patientsQueryConfig);
  const result = await loadForPage(() => listPatientsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <PatientsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deletePatientAction}
      canUpdate={iam.permissions.includes("patient:update")}
      canDelete={iam.permissions.includes("patient:delete")}
      // Booking belongs to the front desk.
      canBook={false}
      area="administration"
      account={iam.permissions.includes("patient:link") ? { link: linkPatientUserAction, unlink: unlinkPatientUserAction } : undefined}
    />
  );
}
