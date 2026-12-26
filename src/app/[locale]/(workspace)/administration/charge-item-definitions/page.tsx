import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { ChargeItemDefinitionsTable } from "@/modules/administration/client/charge-item-definitions/tables/charge-item-definitions-table";
import { chargeItemDefinitionsQueryConfig } from "@/modules/administration/entities/charge-item-definition";
import { deleteChargeItemDefinitionAction } from "@/modules/administration/server/actions/charge-item-definitions";
import { listChargeItemDefinitionsController } from "@/modules/administration/server/interface-adapters/charge-item-definitions";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/charge-item-definitions">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.chargeItemDefinitions");
  return { title: t("meta.title") };
}

export default async function ChargeItemDefinitionsPage({ searchParams }: Props) {
  const t = await getTranslations("administration.chargeItemDefinitions");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <NewChargeItemDefinitionLink label={t("new")} />
        </Suspense>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={6} rows={10} />}>
        <ChargeItemDefinitionsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewChargeItemDefinitionLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("charge_item_definition:create")) return null;
  return (
    <Link href="/administration/charge-item-definitions/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function ChargeItemDefinitionsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("administration-charge-item-definitions:read");
  const iam = await getRequestIamContext();

  const query = parseTableQuery(await searchParams, chargeItemDefinitionsQueryConfig);
  const result = await loadForPage(() => listChargeItemDefinitionsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <ChargeItemDefinitionsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteChargeItemDefinitionAction}
      canUpdate={iam?.permissions.includes("charge_item_definition:update") ?? false}
      canDelete={iam?.permissions.includes("charge_item_definition:delete") ?? false}
    />
  );
}
