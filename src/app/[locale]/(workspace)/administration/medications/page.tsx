import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { MedicationsTable } from "@/modules/administration/client/medications/tables/medications-table";
import { medicationsQueryConfig } from "@/modules/administration/entities/medication";
import { deleteMedicationAction } from "@/modules/administration/server/actions/medications";
import { listMedicationsController } from "@/modules/administration/server/interface-adapters/medications";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/medications">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.medications");
  return { title: t("meta.title") };
}

export default async function MedicationsPage({ searchParams }: Props) {
  const t = await getTranslations("administration.medications");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <NewMedicationLink label={t("new")} />
        </Suspense>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
        <MedicationsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewMedicationLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("medication:create")) return null;
  return (
    <Link href="/administration/medications/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function MedicationsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("administration-medications:read");
  const iam = await getRequestIamContext();
  const permissions = iam?.permissions ?? [];

  const query = parseTableQuery(await searchParams, medicationsQueryConfig);
  const result = await loadForPage(() => listMedicationsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <MedicationsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteMedicationAction}
      canUpdate={permissions.includes("medication:update")}
      canDelete={permissions.includes("medication:delete")}
    />
  );
}
