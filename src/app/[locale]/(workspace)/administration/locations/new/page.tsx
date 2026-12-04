import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateLocationForm } from "@/modules/administration/client/locations/forms/create-location-form";
import { createLocationAction, createLocationFromJsonAction } from "@/modules/administration/server/actions/locations";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "Location",
  "name": "Ward 3",
  "status": "active"
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.locations.create");
  return { title: t("meta.title") };
}

export default async function NewLocationPage() {
  const t = await getTranslations("administration.locations.create");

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
  await requirePermission("location:create");
  return (
    <FhirCreateTabs
      form={<CreateLocationForm action={createLocationAction} />}
      jsonAction={createLocationFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/locations"
      cancelHref="/administration/locations"
    />
  );
}
