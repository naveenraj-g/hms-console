import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreatePlanDefinitionForm } from "@/modules/administration/client/plan-definitions/forms/create-plan-definition-form";
import {
  createPlanDefinitionAction,
  createPlanDefinitionFromJsonAction,
} from "@/modules/administration/server/actions/plan-definitions";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "PlanDefinition",
  "title": "Fever Workup Protocol",
  "name": "fever_workup_protocol",
  "status": "active",
  "type": {
    "coding": [{ "system": "http://terminology.hl7.org/CodeSystem/plan-definition-type", "code": "order-set" }]
  },
  "action": [
    { "title": "Complete Blood Count", "priority": "routine" }
  ]
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.planDefinitions.create");
  return { title: t("meta.title") };
}

export default async function NewPlanDefinitionPage() {
  const t = await getTranslations("administration.planDefinitions.create");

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
  await requirePermission("plan_definition:create");
  return (
    <FhirCreateTabs
      form={<CreatePlanDefinitionForm action={createPlanDefinitionAction} />}
      jsonAction={createPlanDefinitionFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/plan-definitions"
      cancelHref="/administration/plan-definitions"
    />
  );
}
