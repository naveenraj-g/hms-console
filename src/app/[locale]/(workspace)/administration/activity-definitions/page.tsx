import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ActivityDefinitionsTable } from "@/modules/administration/client/activity-definitions/tables/activity-definitions-table";
import { activityDefinitionsQueryConfig } from "@/modules/administration/entities/activity-definition";
import { deleteActivityDefinitionAction } from "@/modules/administration/server/actions/activity-definitions";
import { listActivityDefinitionsController } from "@/modules/administration/server/interface-adapters/activity-definitions";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/activity-definitions">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.activityDefinitions");
  return { title: t("meta.title") };
}

export default async function ActivityDefinitionsPage({ searchParams }: Props) {
  const t = await getTranslations("administration.activityDefinitions");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <NewActivityDefinitionLink label={t("new")} />
        </Suspense>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
        <ActivityDefinitionsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewActivityDefinitionLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("activity_definition:create")) return null;
  return (
    <Link href="/administration/activity-definitions/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function ActivityDefinitionsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("administration-activity-definitions:read");
  const iam = await getRequestIamContext();

  const query = parseTableQuery(await searchParams, activityDefinitionsQueryConfig);
  const result = await loadForPage(() => listActivityDefinitionsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <ActivityDefinitionsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteActivityDefinitionAction}
      canUpdate={iam?.permissions.includes("activity_definition:update") ?? false}
      canDelete={iam?.permissions.includes("activity_definition:delete") ?? false}
    />
  );
}
