import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { CreateCareTeamForm } from "@/modules/administration/client/care-teams/forms/create-care-team-form";
import {
  createCareTeamAction,
  createCareTeamFromJsonAction,
} from "@/modules/administration/server/actions/care-teams";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "CareTeam",
  "status": "active",
  "name": "ICU Rapid Response Team",
  "category": [
    { "text": "Clinical care team" }
  ],
  "participant": [
    {
      "role": [{ "text": "Attending Physician" }],
      "member": { "display": "Dr. Anita Sharma" }
    }
  ]
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.careTeams.create");
  return { title: t("meta.title") };
}

export default async function NewCareTeamPage() {
  const t = await getTranslations("administration.careTeams.create");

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
  await requirePermission("care_team:create");
  return (
    <FhirCreateTabs
      form={<CreateCareTeamForm action={createCareTeamAction} />}
      jsonAction={createCareTeamFromJsonAction}
      example={EXAMPLE}
      successHref="/administration/care-teams"
      cancelHref="/administration/care-teams"
    />
  );
}
