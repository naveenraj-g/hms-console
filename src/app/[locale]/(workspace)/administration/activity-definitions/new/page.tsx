import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateActivityDefinitionForm } from "@/modules/administration/client/activity-definitions/forms/create-activity-definition-form";
import {
  createActivityDefinitionAction,
  createActivityDefinitionFromJsonAction,
} from "@/modules/administration/server/actions/activity-definitions";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "ActivityDefinition",
  "title": "Complete Blood Count (CBC)",
  "name": "complete_blood_count",
  "status": "active",
  "kind": "ServiceRequest",
  "code": {
    "coding": [{ "system": "http://loinc.org", "code": "58410-2", "display": "CBC panel - Blood by Automated count" }],
    "text": "Complete Blood Count"
  },
  "intent": "order",
  "priority": "routine"
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.activityDefinitions.create");
  return { title: t("meta.title") };
}

export default async function NewActivityDefinitionPage() {
  const t = await getTranslations("administration.activityDefinitions.create");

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
  await requirePermission("activity_definition:create");
  return (
    <FhirCreateTabs
      form={<CreateActivityDefinitionForm action={createActivityDefinitionAction} />}
      jsonAction={createActivityDefinitionFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/activity-definitions"
      cancelHref="/administration/activity-definitions"
    />
  );
}
