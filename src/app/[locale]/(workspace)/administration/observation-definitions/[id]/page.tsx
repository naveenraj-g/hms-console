import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { EditObservationDefinitionForm } from "@/modules/administration/client/observation-definitions/forms/edit-observation-definition-form";
import { updateObservationDefinitionAction } from "@/modules/administration/server/actions/observation-definitions";
import { getObservationDefinitionController } from "@/modules/administration/server/interface-adapters/observation-definitions";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/observation-definitions/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.observationDefinitions.edit");
  return { title: t("meta.title") };
}

export default async function EditObservationDefinitionPage({ params }: Props) {
  const t = await getTranslations("administration.observationDefinitions.edit");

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
  if (!/^[A-Za-z0-9\-.]{1,64}$/.test(id)) notFound();

  await requirePermission("observation_definition:update");
  const result = await loadForPage(() => getObservationDefinitionController(id));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <FreshOnNavigation resetKey={id}>
      <EditObservationDefinitionForm action={updateObservationDefinitionAction} definition={result.data} />
    </FreshOnNavigation>
  );
}
