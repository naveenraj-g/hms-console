import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { billingPaths } from "@/modules/billing/entities/billing";

/** The old address of one patient's bill: it went to the lab orders desk. */
export default async function OldBillingPatientPage({ params }: PageProps<"/[locale]/billing/patients/[patientId]">) {
  const { patientId } = await params;
  redirect({ href: billingPaths.patient("order", patientId), locale: await getLocale() });
}
