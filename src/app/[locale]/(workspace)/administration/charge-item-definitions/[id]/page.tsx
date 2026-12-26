import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { EditChargeItemDefinitionForm } from "@/modules/administration/client/charge-item-definitions/forms/edit-charge-item-definition-form";
import { updateChargeItemDefinitionAction } from "@/modules/administration/server/actions/charge-item-definitions";
import { getChargeItemDefinitionController } from "@/modules/administration/server/interface-adapters/charge-item-definitions";
import { FHIR_ID } from "@/modules/shared/entities/fhir";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/charge-item-definitions/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.chargeItemDefinitions.edit");
  return { title: t("meta.title") };
}

export default async function EditChargeItemDefinitionPage({ params }: Props) {
  const t = await getTranslations("administration.chargeItemDefinitions.edit");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Form params={params} />
      </Suspense>
    </div>
  );
}

async function Form({ params }: { params: Props["params"] }) {
  const { id } = await params;
  if (!FHIR_ID.test(id)) notFound();

  await requirePermission("charge_item_definition:update");
  const result = await loadForPage(() => getChargeItemDefinitionController(id));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <FreshOnNavigation resetKey={id}>
      <EditChargeItemDefinitionForm action={updateChargeItemDefinitionAction} definition={result.data} />
    </FreshOnNavigation>
  );
}

