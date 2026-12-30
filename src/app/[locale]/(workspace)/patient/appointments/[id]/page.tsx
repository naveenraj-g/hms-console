import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { PatientAppointmentDetails } from "@/modules/patients/client/portal/patient-appointment-details";

type Props = PageProps<"/[locale]/patient/appointments/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.portal.appointmentDetail");
  return { title: t("metaTitle") };
}

export default async function PatientAppointmentDetailPage({ params }: Props) {
  const { id } = await params;
  const t = await getTranslations("patients.portal.appointmentDetail");

  return (
    <div className="flex w-full flex-col gap-6 p-4 sm:p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
      </header>
      <PatientAppointmentDetails id={id} />
    </div>
  );
}
