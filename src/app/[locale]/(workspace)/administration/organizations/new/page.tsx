import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateOrganizationForm } from "@/modules/administration/client/organizations/forms/create-organization-form";
import { createOrganizationAction, createOrganizationFromJsonAction } from "@/modules/administration/server/actions/organizations";
import { unstable_rethrow } from "next/navigation";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { getOrganizationController } from "@/modules/administration/server/interface-adapters/organizations";
import { emptyReference } from "@/modules/shared/entities/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "Organization",
  "name": "City General Hospital",
  "active": true
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.organizations.create");
  return { title: t("meta.title") };
}

type Props = PageProps<"/[locale]/administration/organizations/new">;

export default async function NewOrganizationPage({ searchParams }: Props) {
  const t = await getTranslations("administration.organizations.create");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

/** "Add inside" opens this page with `?partOf=<id>`: the parent is read here (the id is untrusted) and chosen in the form. */
async function parentFromUrl(searchParams: Props["searchParams"]) {
  const id = (await searchParams).partOf;
  if (typeof id !== "string" || !/^[A-Za-z0-9\-.]{1,64}$/.test(id)) return undefined;
  try {
    const parent = await getOrganizationController(id);
    return parent.active ? { ...emptyReference(), reference: `Organization/${parent.id}`, display: parent.name } : undefined;
  } catch (error) {
    unstable_rethrow(error);
    return undefined;
  }
}

/** The list the user came from: the hierarchy when "Add inside" was used there (the table is the default view). */
async function listHrefFromUrl(searchParams: Props["searchParams"]) {
  return (await searchParams).view === "tree" ? "/administration/organizations?view=tree" : "/administration/organizations";
}

async function Form({ searchParams }: { searchParams: Props["searchParams"] }) {
  // Creating needs the FHIR permission itself; the menu permission only opens the list.
  await requirePermission("organization:create");
  const partOf = await parentFromUrl(searchParams);
  const listHref = await listHrefFromUrl(searchParams);
  return (
    <FhirCreateTabs
      form={<CreateOrganizationForm action={createOrganizationAction} initial={partOf ? { partOf } : undefined} listHref={listHref} />}
      jsonAction={createOrganizationFromJsonAction}
      example={EXAMPLE}
      successHref={listHref}
      cancelHref={listHref}
      resetKey={partOf?.reference}
    />
  );
}
