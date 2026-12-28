import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { EditCareTeamForm } from "@/modules/administration/client/care-teams/forms/edit-care-team-form";
import { updateCareTeamAction } from "@/modules/administration/server/actions/care-teams";
import { getCareTeamController } from "@/modules/administration/server/interface-adapters/care-teams";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { NotFoundError, loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/care-teams/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.careTeams.edit");
  return { title: t("meta.title") };
}

export default async function EditCareTeamPage({ params }: Props) {
  const { id } = await params;
  const t = await getTranslations("administration.careTeams.edit");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Form id={id} />
      </Suspense>
    </div>
  );
}

async function Form({ id }: { id: string }) {
  await requirePermission("care_team:update");
  const result = await loadForPage(() => getCareTeamController(id));
  if (result.error instanceof NotFoundError) notFound();
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <FreshOnNavigation resetKey={id}>
      <EditCareTeamForm action={updateCareTeamAction} careTeam={result.data} />
    </FreshOnNavigation>
  );
}
