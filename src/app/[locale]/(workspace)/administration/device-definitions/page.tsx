import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { DeviceDefinitionsTable } from "@/modules/administration/client/device-definitions/tables/device-definitions-table";
import { deviceDefinitionsQueryConfig } from "@/modules/administration/entities/device-definition";
import { deleteDeviceDefinitionAction } from "@/modules/administration/server/actions/device-definitions";
import { listDeviceDefinitionsController } from "@/modules/administration/server/interface-adapters/device-definitions";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/device-definitions">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.deviceDefinitions");
  return { title: t("meta.title") };
}

export default async function DeviceDefinitionsPage({ searchParams }: Props) {
  const t = await getTranslations("administration.deviceDefinitions");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <NewDeviceDefinitionLink label={t("new")} />
        </Suspense>
      </header>

      <Suspense fallback={<DataTableSkeleton columns={7} rows={10} />}>
        <DeviceDefinitionsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewDeviceDefinitionLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("device_definition:create")) return null;
  return (
    <Link href="/administration/device-definitions/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function DeviceDefinitionsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("administration-device-definitions:read");
  const iam = await getRequestIamContext();
  const permissions = iam?.permissions ?? [];

  const query = parseTableQuery(await searchParams, deviceDefinitionsQueryConfig);
  const result = await loadForPage(() => listDeviceDefinitionsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <DeviceDefinitionsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteDeviceDefinitionAction}
      canUpdate={permissions.includes("device_definition:update")}
      canDelete={permissions.includes("device_definition:delete")}
    />
  );
}
