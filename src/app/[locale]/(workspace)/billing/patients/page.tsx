import { redirect } from "@/i18n/navigation";
import { billingPaths } from "@/modules/billing/entities/billing";
import { getLocale } from "next-intl/server";

/** The old address of the billing desk, before it was split into Lab orders and Medications. */
export default async function OldBillingPatientsPage() {
  redirect({ href: billingPaths.list("order"), locale: await getLocale() });
}
