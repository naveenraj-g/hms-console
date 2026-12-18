import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { PatientDetails } from "@/modules/patients/client/patients/tables/patient-details";
import { getPatientController } from "@/modules/patients/server/interface-adapters/patients";
import { FormServerError } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";
import { loadForPage } from "@/modules/shared/server/errors";

type Props = PageProps<"/[locale]/administration/patients/[id]">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("patients.patients.workspace");
  return { title: t("meta.overview") };
}

/** The patient's overview: every detail the record holds, read-only. */
export default function PatientOverviewPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <Overview params={params} />
    </Suspense>
  );
}

async function Overview({ params }: { params: Props["params"] }) {
  const { id } = await params;
  if (!/^[A-Za-z0-9\-.]{1,64}$/.test(id)) notFound();

  await requirePermission("administration-patients:read");
  const result = await loadForPage(() => getPatientController(id));
  if (result.error) return <FormServerError error={result.error} />;

  return (
    <div className="@container">
      <PatientDetails patient={result.data} />
    </div>
  );
}
