import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateOrganizationForm } from "@/modules/administration/client/organizations/forms/create-organization-form";
import { createOrganizationAction, createOrganizationFromJsonAction } from "@/modules/administration/server/actions/organizations";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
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

export default async function NewOrganizationPage() {
  const t = await getTranslations("administration.organizations.create");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  // Creating needs the FHIR permission itself; the menu permission only opens the list.
  await requirePermission("organization:create");
  return (
    <FhirCreateTabs
      form={<CreateOrganizationForm action={createOrganizationAction} />}
      jsonAction={createOrganizationFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/organizations"
      cancelHref="/administration/organizations"
    />
  );
}
