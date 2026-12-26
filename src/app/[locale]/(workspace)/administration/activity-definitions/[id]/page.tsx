import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { ACTIVITY_DEFINITION_ID } from "@/modules/administration/entities/activity-definition";
import { EditActivityDefinitionForm } from "@/modules/administration/client/activity-definitions/forms/edit-activity-definition-form";
import { updateActivityDefinitionAction } from "@/modules/administration/server/actions/activity-definitions";
import { getActivityDefinitionController } from "@/modules/administration/server/interface-adapters/activity-definitions";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/activity-definitions/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.activityDefinitions.edit");
  return { title: t("meta.title") };
}

export default async function EditActivityDefinitionPage({ params }: Props) {
  const t = await getTranslations("administration.activityDefinitions.edit");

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
  if (!ACTIVITY_DEFINITION_ID.test(id)) notFound();

  await requirePermission("activity_definition:update");
  const result = await loadForPage(() => getActivityDefinitionController(id));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <FreshOnNavigation resetKey={id}>
      <EditActivityDefinitionForm action={updateActivityDefinitionAction} definition={result.data} />
    </FreshOnNavigation>
  );
}
