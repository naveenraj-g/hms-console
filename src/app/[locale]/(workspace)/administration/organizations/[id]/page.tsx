import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { EditOrganizationForm } from "@/modules/administration/client/organizations/forms/edit-organization-form";
import { updateOrganizationAction } from "@/modules/administration/server/actions/organizations";
import { getOrganizationController } from "@/modules/administration/server/interface-adapters/organizations";
import { FormServerError } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/organizations/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.organizations.edit");
  return { title: t("meta.title") };
}

export default async function EditOrganizationPage({ params, searchParams }: Props) {
  const t = await getTranslations("administration.organizations.edit");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Form params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Form({ params, searchParams }: { params: Props["params"]; searchParams: Props["searchParams"] }) {
  const { id } = await params;
  // The id comes from the URL (untrusted): anything that cannot be a FHIR id is simply not found.
  if (!/^[A-Za-z0-9\-.]{1,64}$/.test(id)) notFound();

  await requirePermission("organization:update");
  const result = await loadForPage(() => getOrganizationController(id));
  if (result.error) return <FormServerError error={result.error} />;

  return <EditOrganizationForm action={updateOrganizationAction} organization={result.data} listHref={(await searchParams).view === "tree" ? "/administration/organizations?view=tree" : undefined} />;
}
