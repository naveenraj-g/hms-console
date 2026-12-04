import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { organizationsQueryConfig } from "@/modules/administration/entities/organization";
import { listOrganizationsController } from "@/modules/administration/server/interface-adapters/organizations/list-organizations.controller";
import { OrganizationsTable } from "@/modules/administration/client/organizations/tables/organizations-table";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { deleteOrganizationAction } from "@/modules/administration/server/actions/delete-organization.action";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/organizations">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.organizations");
  return { title: t("meta.title") };
}

export default async function OrganizationsPage({ searchParams }: Props) {
  const t = await getTranslations("administration.organizations");

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <NewOrganizationLink label={t("new")} />
        </Suspense>
      </header>

      {/* Reading the request (session, IAM, search params) is request-time work: it streams inside Suspense. */}
      <Suspense fallback={<DataTableSkeleton columns={6} rows={10} />}>
        <OrganizationsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewOrganizationLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("organization:create")) return null;
  return (
    <Link href="/administration/organizations/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function OrganizationsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  // Page access is its menu permission; the data itself is checked by the gateway from the user's token.
  const { iam } = await requirePermission("administration-organizations:read");

  // 1. Validate the URL (untrusted), 2. fetch ONE page, 3. render it.
  const query = parseTableQuery(await searchParams, organizationsQueryConfig);
  const result = await loadForPage(() => listOrganizationsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <OrganizationsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteOrganizationAction}
      canUpdate={iam.permissions.includes("organization:update")}
      canDelete={iam.permissions.includes("organization:delete")}
    />
  );
}
