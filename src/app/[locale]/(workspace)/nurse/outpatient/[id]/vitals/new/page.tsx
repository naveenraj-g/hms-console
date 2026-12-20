import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { VitalsFormPage } from "@/modules/nurse/server/vitals-form-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nurse.vitals.form");
  return { title: t("addTitle") };
}

export default function AddVitalsPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="mx-auto w-full max-w-5xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <VitalsFormPage params={params} />
      </Suspense>
    </div>
  );
}
