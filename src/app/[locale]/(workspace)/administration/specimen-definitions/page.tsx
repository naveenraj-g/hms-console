import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { SpecimenDefinitionsTable } from "@/modules/administration/client/specimen-definitions/tables/specimen-definitions-table";
import { specimenDefinitionsQueryConfig } from "@/modules/administration/entities/specimen-definition";
import { deleteSpecimenDefinitionAction } from "@/modules/administration/server/actions/specimen-definitions";
import { listSpecimenDefinitionsController } from "@/modules/administration/server/interface-adapters/specimen-definitions";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/specimen-definitions">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.specimenDefinitions");
  return { title: t("meta.title") };
}

export default async function SpecimenDefinitionsPage({ searchParams }: Props) {
  const t = await getTranslations("administration.specimenDefinitions");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <NewSpecimenDefinitionLink label={t("new")} />
        </Suspense>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={6} rows={10} />}>
        <SpecimenDefinitionsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewSpecimenDefinitionLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("specimen_definition:create")) return null;
  return (
    <Link href="/administration/specimen-definitions/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function SpecimenDefinitionsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("administration-specimen-definitions:read");
  const iam = await getRequestIamContext();

  const query = parseTableQuery(await searchParams, specimenDefinitionsQueryConfig);
  const result = await loadForPage(() => listSpecimenDefinitionsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <SpecimenDefinitionsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteSpecimenDefinitionAction}
      canUpdate={iam?.permissions.includes("specimen_definition:update") ?? false}
      canDelete={iam?.permissions.includes("specimen_definition:delete") ?? false}
    />
  );
}
