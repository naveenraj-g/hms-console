import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateHealthcareServiceForm } from "@/modules/administration/client/healthcare-services/forms/create-healthcare-service-form";
import { createHealthcareServiceAction, createHealthcareServiceFromJsonAction } from "@/modules/administration/server/actions/healthcare-services";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "HealthcareService",
  "name": "Cardiology outpatient",
  "active": true
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.healthcareServices.create");
  return { title: t("meta.title") };
}

export default async function NewHealthcareServicePage() {
  const t = await getTranslations("administration.healthcareServices.create");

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
  await requirePermission("healthcare_service:create");
  return (
    <FhirCreateTabs
      form={<CreateHealthcareServiceForm action={createHealthcareServiceAction} />}
      jsonAction={createHealthcareServiceFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/healthcare-services"
      cancelHref="/administration/healthcare-services"
    />
  );
}
