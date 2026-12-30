import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PatientProfileForm } from "@/modules/patients/client/portal/patient-profile-form";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.portal.profile");
  return { title: t("metaTitle") };
}

export default async function PatientProfilePage() {
  const t = await getTranslations("patients.portal.profile");

  return (
    <div className="flex w-full flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <PatientProfileForm />
    </div>
  );
}
