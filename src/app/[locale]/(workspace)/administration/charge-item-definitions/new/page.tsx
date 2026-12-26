import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateChargeItemDefinitionForm } from "@/modules/administration/client/charge-item-definitions/forms/create-charge-item-definition-form";
import {
  createChargeItemDefinitionAction,
  createChargeItemDefinitionFromJsonAction,
} from "@/modules/administration/server/actions/charge-item-definitions";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "ChargeItemDefinition",
  "url": "http://hms.local/ChargeItemDefinition/cbc",
  "title": "Complete Blood Count (CBC) Tariff",
  "status": "active",
  "propertyGroup": [
    {
      "priceComponent": [
        {
          "type": "base",
          "amount": { "value": 350, "currency": "INR" }
        }
      ]
    }
  ]
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.chargeItemDefinitions.create");
  return { title: t("meta.title") };
}

export default async function NewChargeItemDefinitionPage() {
  const t = await getTranslations("administration.chargeItemDefinitions.create");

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
  await requirePermission("charge_item_definition:create");
  return (
    <FhirCreateTabs
      form={<CreateChargeItemDefinitionForm action={createChargeItemDefinitionAction} />}
      jsonAction={createChargeItemDefinitionFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/charge-item-definitions"
      cancelHref="/administration/charge-item-definitions"
    />
  );
}
