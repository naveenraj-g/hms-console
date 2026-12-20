import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { VitalsPage } from "@/modules/nurse/server/vitals-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nurse.vitals");
  return { title: t("title") };
}

export default function NurseVitalsPage({ params }: PageProps<"/[locale]/nurse/outpatient/[id]">) {
  return (
    <div className="mx-auto w-full max-w-6xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <VitalsPage params={params} />
      </Suspense>
    </div>
  );
}
