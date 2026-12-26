import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { PlanDefinitionsTable } from "@/modules/administration/client/plan-definitions/tables/plan-definitions-table";
import { planDefinitionsQueryConfig } from "@/modules/administration/entities/plan-definition";
import { deletePlanDefinitionAction } from "@/modules/administration/server/actions/plan-definitions";
import { listPlanDefinitionsController } from "@/modules/administration/server/interface-adapters/plan-definitions";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/plan-definitions">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.planDefinitions");
  return { title: t("meta.title") };
}

export default async function PlanDefinitionsPage({ searchParams }: Props) {
  const t = await getTranslations("administration.planDefinitions");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <NewPlanDefinitionLink label={t("new")} />
        </Suspense>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
        <PlanDefinitionsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewPlanDefinitionLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("plan_definition:create")) return null;
  return (
    <Link href="/administration/plan-definitions/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function PlanDefinitionsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("administration-plan-definitions:read");
  const iam = await getRequestIamContext();

  const query = parseTableQuery(await searchParams, planDefinitionsQueryConfig);
  const result = await loadForPage(() => listPlanDefinitionsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <PlanDefinitionsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deletePlanDefinitionAction}
      canUpdate={iam?.permissions.includes("plan_definition:update") ?? false}
      canDelete={iam?.permissions.includes("plan_definition:delete") ?? false}
    />
  );
}
