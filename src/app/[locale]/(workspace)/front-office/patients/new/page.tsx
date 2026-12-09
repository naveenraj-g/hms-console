import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { PatientRegistrationForm } from "@/modules/patients/client/patients/forms/registration-form";
import { createPatientRegistrationAction } from "@/modules/patients/server/actions/patients";
import { FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.patients.create");
  return { title: t("meta.title") };
}

export default async function NewPatientPage() {
  const t = await getTranslations("patients.patients.create");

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
  // Creating needs the FHIR permission itself; the menu permission only opens the list.
  await requirePermission("patient:create");
  // Starts empty on every visit: Next keeps the state of a page you leave, including a rejected form and its error.
  return (
    <FreshOnNavigation>
      <PatientRegistrationForm action={createPatientRegistrationAction} />
    </FreshOnNavigation>
  );
}
