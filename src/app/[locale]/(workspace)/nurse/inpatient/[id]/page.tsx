import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { StayPage } from "@/modules/nurse/server/stay-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nurse.stay");
  return { title: t("title") };
}

export default function NurseStayPage({ params, searchParams }: PageProps<"/[locale]/nurse/inpatient/[id]">) {
  return (
    <div className="mx-auto w-full max-w-7xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <StayPage params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
