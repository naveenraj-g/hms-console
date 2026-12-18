import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { EditPatientForm } from "@/modules/patients/client/patients/forms/fhir/edit-patient-form";
import { updatePatientAction } from "@/modules/patients/server/actions/patients";
import { getPatientController } from "@/modules/patients/server/interface-adapters/patients";
import { FormServerError, FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/patients/[id]/edit">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.patients.edit");
  return { title: t("meta.title") };
}

export default async function EditPatientPage({ params }: Props) {
  const t = await getTranslations("patients.patients.edit");

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold">{t("title")}</h2>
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

  await requirePermission("patient:update");
  const result = await loadForPage(() => getPatientController(id));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <FreshOnNavigation resetKey={id}>
      <EditPatientForm area="administration" action={updatePatientAction} patient={result.data} />
    </FreshOnNavigation>
  );
}
