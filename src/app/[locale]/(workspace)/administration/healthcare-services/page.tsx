import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { healthcareServicesQueryConfig } from "@/modules/administration/entities/healthcare-service";
import { listHealthcareServicesController } from "@/modules/administration/server/interface-adapters/healthcare-services/list-healthcare-services.controller";
import { HealthcareServicesTable } from "@/modules/administration/client/healthcare-services/tables/healthcare-services-table";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { deleteHealthcareServiceAction } from "@/modules/administration/server/actions/delete-healthcare-service.action";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/healthcare-services">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.healthcareServices");
  return { title: t("meta.title") };
}

export default async function HealthcareServicesPage({ searchParams }: Props) {
  const t = await getTranslations("administration.healthcareServices");

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <NewHealthcareServiceLink label={t("new")} />
        </Suspense>
      </header>

      {/* Reading the request (session, IAM, search params) is request-time work: it streams inside Suspense. */}
      <Suspense fallback={<DataTableSkeleton columns={6} rows={10} />}>
        <HealthcareServicesList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewHealthcareServiceLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("healthcare_service:create")) return null;
  return (
    <Link href="/administration/healthcare-services/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function HealthcareServicesList({ searchParams }: { searchParams: Props["searchParams"] }) {
  // Page access is its menu permission; the data itself is checked by the gateway from the user's token.
  const { iam } = await requirePermission("administration-healthcare-services:read");

  // 1. Validate the URL (untrusted), 2. fetch ONE page, 3. render it.
  const query = parseTableQuery(await searchParams, healthcareServicesQueryConfig);
  const result = await loadForPage(() => listHealthcareServicesController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <HealthcareServicesTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteHealthcareServiceAction}
      canUpdate={iam.permissions.includes("healthcare_service:update")}
      canDelete={iam.permissions.includes("healthcare_service:delete")}
    />
  );
}
