import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateDeviceDefinitionForm } from "@/modules/administration/client/device-definitions/forms/create-device-definition-form";
import {
  createDeviceDefinitionAction,
  createDeviceDefinitionFromJsonAction,
} from "@/modules/administration/server/actions/device-definitions";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "DeviceDefinition",
  "deviceName": [
    { "name": "Mindray BC-5150 Hematology Analyzer", "type": "user-friendly-name" }
  ],
  "manufacturerString": "Mindray",
  "modelNumber": "BC-5150",
  "type": { "text": "Hematology analyzer" }
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.deviceDefinitions.create");
  return { title: t("meta.title") };
}

export default async function NewDeviceDefinitionPage() {
  const t = await getTranslations("administration.deviceDefinitions.create");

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
  await requirePermission("device_definition:create");
  return (
    <FhirCreateTabs
      form={<CreateDeviceDefinitionForm action={createDeviceDefinitionAction} />}
      jsonAction={createDeviceDefinitionFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/device-definitions"
      cancelHref="/administration/device-definitions"
    />
  );
}
