import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ObservationDefinitionsTable } from "@/modules/administration/client/observation-definitions/tables/observation-definitions-table";
import { observationDefinitionsQueryConfig } from "@/modules/administration/entities/observation-definition";
import { deleteObservationDefinitionAction } from "@/modules/administration/server/actions/observation-definitions";
import { listObservationDefinitionsController } from "@/modules/administration/server/interface-adapters/observation-definitions";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/observation-definitions">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.observationDefinitions");
  return { title: t("meta.title") };
}

export default async function ObservationDefinitionsPage({ searchParams }: Props) {
  const t = await getTranslations("administration.observationDefinitions");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <NewObservationDefinitionLink label={t("new")} />
        </Suspense>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
        <ObservationDefinitionsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewObservationDefinitionLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("observation_definition:create")) return null;
  return (
    <Link href="/administration/observation-definitions/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function ObservationDefinitionsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  // Page access stays on its menu permission; mutations/data use observation_definition:* keys.
  const { iam } = await requirePermission("administration-observation-definitions:read");

  const query = parseTableQuery(await searchParams, observationDefinitionsQueryConfig);
  const result = await loadForPage(() => listObservationDefinitionsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <ObservationDefinitionsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteObservationDefinitionAction}
      canUpdate={iam.permissions.includes("observation_definition:update")}
      canDelete={iam.permissions.includes("observation_definition:delete")}
    />
  );
}
