import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ListTreeIcon, TableIcon } from "lucide-react";
import { LocationsHierarchy } from "@/modules/administration/client/locations/tree/locations-hierarchy";
import { ViewToggle } from "@/modules/shared/client/hierarchy";
import { locationsQueryConfig } from "@/modules/administration/entities/location";
import { listLocationsController } from "@/modules/administration/server/interface-adapters/locations";
import { LocationsTable } from "@/modules/administration/client/locations/tables/locations-table";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { deleteLocationAction } from "@/modules/administration/server/actions/locations";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/locations">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.locations");
  return { title: t("meta.title") };
}

export default async function LocationsPage({ searchParams }: Props) {
  const t = await getTranslations("administration.locations");

  // With the hierarchy on screen (it marks itself `data-fill-height`) the page is exactly as tall as the screen below the
  // top bar (h-14), and the hierarchy takes what is left under the title.
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-6 lg:has-[[data-fill-height]]:h-[calc(100dvh-3.5rem)]">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Suspense>
            <LocationsViewToggle searchParams={searchParams} />
          </Suspense>
          <Suspense>
            <NewLocationLink label={t("new")} />
          </Suspense>
        </div>
      </header>

      {/* Reading the request (session, IAM, search params) is request-time work: it streams inside Suspense. */}
      <Suspense fallback={<DataTableSkeleton columns={6} rows={10} />}>
        <LocationsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The containment tree is the default; `?view=table` shows the table. The choice is in the address, so it can be shared. */
async function LocationsViewToggle({ searchParams }: { searchParams: Props["searchParams"] }) {
  const t = await getTranslations("administration.locations.tree.views");
  const current = (await searchParams).view === "table" ? "table" : "tree";
  return (
    <ViewToggle
      label={t("label")}
      current={current}
      options={[
        { id: "tree", label: t("tree"), href: "/administration/locations", icon: <ListTreeIcon aria-hidden="true" /> },
        { id: "table", label: t("table"), href: "/administration/locations?view=table", icon: <TableIcon aria-hidden="true" /> },
      ]}
    />
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewLocationLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("location:create")) return null;
  return (
    <Link href="/administration/locations/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function LocationsList({ searchParams }: { searchParams: Props["searchParams"] }) {
  // Page access is its menu permission; the data itself is checked by the gateway from the user's token.
  const { iam } = await requirePermission("administration-locations:read");

  const params = await searchParams;
  if (params.view !== "table") {
    return (
      <LocationsHierarchy
        canCreate={iam.permissions.includes("location:create")}
        canUpdate={iam.permissions.includes("location:update")}
        canDelete={iam.permissions.includes("location:delete")}
        deleteAction={deleteLocationAction}
      />
    );
  }

  // 1. Validate the URL (untrusted), 2. fetch ONE page, 3. render it.
  const query = parseTableQuery(params, locationsQueryConfig);
  const result = await loadForPage(() => listLocationsController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <LocationsTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deleteLocationAction}
      canUpdate={iam.permissions.includes("location:update")}
      canDelete={iam.permissions.includes("location:delete")}
    />
  );
}
