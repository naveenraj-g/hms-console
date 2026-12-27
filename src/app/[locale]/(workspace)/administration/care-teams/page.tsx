import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { CareTeamsTable } from "@/modules/administration/client/care-teams/tables/care-teams-table";
import { careTeamsQueryConfig } from "@/modules/administration/entities/care-team";
import { listCareTeamsController } from "@/modules/administration/server/interface-adapters/care-teams";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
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
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
        <CareTeamsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CareTeamsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("administration-care-teams:read");

  const query = parseTableQuery(await searchParams, careTeamsQueryConfig);
  const result = await loadForPage(() => listCareTeamsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return <CareTeamsTable rows={result.data.rows} rowCount={result.data.rowCount} />;
}
