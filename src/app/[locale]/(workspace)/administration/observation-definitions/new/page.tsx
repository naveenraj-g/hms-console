import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateObservationDefinitionForm } from "@/modules/administration/client/observation-definitions/forms/create-observation-definition-form";
import {
  createObservationDefinitionAction,
  createObservationDefinitionFromJsonAction,
} from "@/modules/administration/server/actions/observation-definitions";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "ObservationDefinition",
  "code": {
    "coding": [{ "system": "http://loinc.org", "code": "718-7", "display": "Hemoglobin [Mass/volume] in Blood" }],
    "text": "Hemoglobin"
  },
  "preferredReportName": "Hemoglobin",
  "permittedDataType": ["Quantity"]
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.observationDefinitions.create");
  return { title: t("meta.title") };
}

export default async function NewObservationDefinitionPage() {
  const t = await getTranslations("administration.observationDefinitions.create");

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
  await requirePermission("observation_definition:create");
  return (
    <FhirCreateTabs
      form={<CreateObservationDefinitionForm action={createObservationDefinitionAction} />}
      jsonAction={createObservationDefinitionFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/observation-definitions"
      cancelHref="/administration/observation-definitions"
    />
  );
}
