import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { EditMedicationForm } from "@/modules/administration/client/medications/forms/edit-medication-form";
import { updateMedicationAction } from "@/modules/administration/server/actions/medications";
import { getMedicationController } from "@/modules/administration/server/interface-adapters/medications";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { NotFoundError, loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/medications/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.medications.edit");
  return { title: t("meta.title") };
}

export default async function EditMedicationPage({ params }: Props) {
  const { id } = await params;
  const t = await getTranslations("administration.medications.edit");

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
  await requirePermission("medication:update");
  const result = await loadForPage(() => getMedicationController(id));
  if (result.error instanceof NotFoundError) notFound();
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <FreshOnNavigation resetKey={id}>
      <EditMedicationForm action={updateMedicationAction} medication={result.data} />
    </FreshOnNavigation>
  );
}
