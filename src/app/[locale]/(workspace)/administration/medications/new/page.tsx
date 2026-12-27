import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateMedicationForm } from "@/modules/administration/client/medications/forms/create-medication-form";
import {
  createMedicationAction,
  createMedicationFromJsonAction,
} from "@/modules/administration/server/actions/medications";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "Medication",
  "status": "active",
  "code": {
    "text": "Paracetamol 500 mg tablet",
    "coding": [{ "system": "http://www.nlm.nih.gov/research/umls/rxnorm", "code": "198440", "display": "Acetaminophen 500 MG Oral Tablet" }]
  },
  "form": {
    "text": "Tablet"
  },
  "ingredient": [
    {
      "itemCodeableConcept": { "text": "Paracetamol" },
      "isActive": true,
      "strength": {
        "numerator": { "value": 500, "unit": "mg" },
        "denominator": { "value": 1, "unit": "tablet" }
      }
    }
  ]
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.medications.create");
  return { title: t("meta.title") };
}

export default async function NewMedicationPage() {
  const t = await getTranslations("administration.medications.create");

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
  await requirePermission("medication:create");
  return (
    <FhirCreateTabs
      form={<CreateMedicationForm action={createMedicationAction} />}
      jsonAction={createMedicationFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/medications"
      cancelHref="/administration/medications"
    />
  );
}
