import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { practitionersQueryConfig } from "@/modules/administration/entities/practitioner";
import { listPractitionersController } from "@/modules/administration/server/interface-adapters/practitioners";
import { PractitionersTable } from "@/modules/administration/client/practitioners/tables/practitioners-table";
import { FormServerError } from "@/modules/shared/client/forms";
import { DataTableSkeleton } from "@/modules/shared/client/table";
import { parseTableQuery } from "@/modules/shared/entities/table/search-params";
import { getRequestIamContext } from "@/modules/shared/server/auth/iam-context";
import { deletePractitionerAction, linkPractitionerUserAction, unlinkPractitionerUserAction } from "@/modules/administration/server/actions/practitioners";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/practitioners">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.practitioners");
  return { title: t("meta.title") };
}

export default async function PractitionersPage({ searchParams }: Props) {
  const t = await getTranslations("administration.practitioners");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Suspense>
          <NewPractitionerLink label={t("new")} />
        </Suspense>
      </header>

      {/* Reading the request (session, IAM, search params) is request-time work: it streams inside Suspense. */}
      <Suspense fallback={<DataTableSkeleton columns={6} rows={10} />}>
        <PractitionersList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** The button shows only to people who may create one (the action checks again). */
async function NewPractitionerLink({ label }: { label: string }) {
  const iam = await getRequestIamContext();
  if (!iam?.permissions.includes("practitioner:create")) return null;
  return (
    <Link href="/administration/practitioners/new" className={cn(buttonVariants())}>
      {label}
    </Link>
  );
}

async function PractitionersList({ searchParams }: { searchParams: Props["searchParams"] }) {
  // Page access is its menu permission; the data itself is checked by the gateway from the user's token.
  const { iam } = await requirePermission("administration-practitioners:read");

  // 1. Validate the URL (untrusted), 2. fetch ONE page, 3. render it.
  const query = parseTableQuery(await searchParams, practitionersQueryConfig);
  const result = await loadForPage(() => listPractitionersController(query));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <PractitionersTable
      rows={result.data.rows}
      rowCount={result.data.rowCount}
      deleteAction={deletePractitionerAction}
      canUpdate={iam.permissions.includes("practitioner:update")}
      canDelete={iam.permissions.includes("practitioner:delete")}
      account={iam.permissions.includes("practitioner:link") ? { link: linkPractitionerUserAction, unlink: unlinkPractitionerUserAction } : undefined}
    />
  );
}
