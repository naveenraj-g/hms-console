import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { ChartPage } from "@/modules/practitioner/server/chart-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("practitioner.chart");
  return { title: t("meta.title") };
}

export default function InpatientChartPage({ params }: PageProps<"/[locale]/practitioner/inpatients/[id]">) {
  return (
    <div className="mx-auto w-full max-w-7xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <ChartPage params={params} kind="inpatient" />
      </Suspense>
    </div>
  );
}
