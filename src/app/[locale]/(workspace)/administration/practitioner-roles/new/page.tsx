import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreatePractitionerRoleForm } from "@/modules/administration/client/practitioner-roles/forms/create-practitioner-role-form";
import { createPractitionerRoleAction, createPractitionerRoleFromJsonAction } from "@/modules/administration/server/actions/practitioner-roles";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "PractitionerRole",
  "active": true,
  "practitioner": { "reference": "Practitioner/1" },
  "organization": { "reference": "Organization/1" }
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.practitionerRoles.create");
  return { title: t("meta.title") };
}

export default async function NewPractitionerRolePage() {
  const t = await getTranslations("administration.practitionerRoles.create");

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
  await requirePermission("practitioner_role:create");
  return (
    <FhirCreateTabs
      form={<CreatePractitionerRoleForm action={createPractitionerRoleAction} />}
      jsonAction={createPractitionerRoleFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/practitioner-roles"
      cancelHref="/administration/practitioner-roles"
    />
  );
}
