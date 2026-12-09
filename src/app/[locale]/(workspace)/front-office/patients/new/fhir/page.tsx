import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { CreatePatientForm } from "@/modules/patients/client/patients/forms/fhir/create-patient-form";
import { patientPaths } from "@/modules/patients/entities/paths";
import { createPatientAction, createPatientFromJsonAction } from "@/modules/patients/server/actions/patients";
import { FhirCreateTabs } from "@/modules/shared/client/fhir";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

const EXAMPLE = `{
  "resourceType": "Patient",
  "active": true,
  "name": [{ "family": "Verma", "given": ["Asha"] }],
  "gender": "female",
  "birthDate": "1990-04-12"
}`;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.patients.create");
  return { title: t("meta.title") };
}

/** The complete FHIR R4 Patient form and the pasted FHIR JSON: kept for what the short registration leaves out. */
export default async function NewPatientFhirPage() {
  const t = await getTranslations("patients.patients.create");

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-6">
      <header className="flex items-start gap-3">
        <Link href={patientPaths.create} aria-label={t("backToRegistration")} title={t("backToRegistration")} className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), "mt-1")}>
          <ArrowLeftIcon aria-hidden="true" />
        </Link>
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("detailedTitle")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("detailedIntro")}</p>
        </div>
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
  return (
    <FhirCreateTabs
      form={<CreatePatientForm action={createPatientAction} />}
      jsonAction={createPatientFromJsonAction}
      example={EXAMPLE}
      successHref="/front-office/patients/{id}"
      cancelHref={patientPaths.create}
    />
  );
}
