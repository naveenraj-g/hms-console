import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { RoundFormPage } from "@/modules/nurse/server/round-form-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nurse.stay.form");
  return { title: t("addTitle") };
}

export default function AddRoundPage({ params, searchParams }: PageProps<"/[locale]/nurse/inpatient/[id]/rounds/new">) {
  return (
    <div className="mx-auto w-full max-w-5xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <RoundFormPage params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
