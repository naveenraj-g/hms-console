import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { WorklistPage } from "@/modules/practitioner/server/worklist-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("practitioner.worklist");
  return { title: t("appointments.title") };
}

export default function DoctorAppointmentsPage() {
  return <WorklistPage view="appointments" />;
}
