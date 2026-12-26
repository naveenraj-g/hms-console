import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateSpecimenDefinitionForm } from "@/modules/administration/client/specimen-definitions/forms/create-specimen-definition-form";
import {
  createSpecimenDefinitionAction,
  createSpecimenDefinitionFromJsonAction,
} from "@/modules/administration/server/actions/specimen-definitions";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "SpecimenDefinition",
  "typeCollected": {
    "text": "Venous blood"
  },
  "timeAspect": "Morning fasting",
  "typeTested": [
    {
      "preference": "preferred",
      "container": {
        "type": { "text": "EDTA tube" },
        "cap": { "text": "Purple cap" }
      }
    }
  ]
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.specimenDefinitions.create");
  return { title: t("meta.title") };
}

export default async function NewSpecimenDefinitionPage() {
  const t = await getTranslations("administration.specimenDefinitions.create");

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
  await requirePermission("specimen_definition:create");
  return (
    <FhirCreateTabs
      form={<CreateSpecimenDefinitionForm action={createSpecimenDefinitionAction} />}
      jsonAction={createSpecimenDefinitionFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/specimen-definitions"
      cancelHref="/administration/specimen-definitions"
    />
  );
}

