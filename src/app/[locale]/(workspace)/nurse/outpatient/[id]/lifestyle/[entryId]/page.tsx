import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { LifestyleFormPage } from "@/modules/nurse/server/lifestyle-form-page";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("nurse.lifestyle.form");
  return { title: t("editTitle") };
}

export default function EditLifestylePage({ params }: { params: Promise<{ id: string; entryId: string }> }) {
  return (
    <div className="mx-auto w-full max-w-5xl p-6">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <LifestyleFormPage params={params} />
      </Suspense>
    </div>
  );
}
