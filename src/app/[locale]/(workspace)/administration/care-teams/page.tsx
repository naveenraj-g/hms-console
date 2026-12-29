import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { CareTeamsTable } from "@/modules/administration/client/care-teams/tables/care-teams-table";
import { careTeamsQueryConfig } from "@/modules/administration/entities/care-team";
import { deleteCareTeamAction } from "@/modules/administration/server/actions/care-teams";
import { listCareTeamsController } from "@/modules/administration/server/interface-adapters/care-teams";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/care-teams">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.careTeams");
  return { title: t("meta.title") };
}

export default async function CareTeamsPage({ searchParams }: Props) {
  const t = await getTranslations("administration.careTeams");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <NewCareTeamLink label={t("new")} />
        </Suspense>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
        <CareTeamsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewCareTeamLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("care_team:create")) return null;
  return (
    <Link href="/administration/care-teams/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function CareTeamsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("administration-care-teams:read");
  const iam = await getRequestIamContext();
  const permissions = iam?.permissions ?? [];

  const query = parseTableQuery(await searchParams, careTeamsQueryConfig);
  const result = await loadForPage(() => listCareTeamsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <CareTeamsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteCareTeamAction}
      canUpdate={permissions.includes("care_team:update")}
      canDelete={permissions.includes("care_team:delete")}
    />
  );
}
