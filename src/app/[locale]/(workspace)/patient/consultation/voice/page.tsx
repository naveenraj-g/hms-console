import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PatientBotPanel } from "@/modules/patients/client/portal/patient-bot-panel";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.portal.bot");
  return { title: t("consultationTitle") };
}

export default async function PatientAskAiVoicePage() {
  return (
    <div className="flex min-h-[calc(100svh-4rem)] w-full flex-1 flex-col gap-6 p-4 sm:p-6">
      <PatientBotPanel mode="voice" variant="consultation" />
    </div>
  );
}
