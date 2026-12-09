import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { AdmissionWorkspace } from "@/modules/admissions/client/admission-workspace";
import { placedBeds } from "@/modules/admissions/entities/admission";
import { admissionPaths } from "@/modules/admissions/entities/paths";
import { getWardDirectory } from "@/modules/admissions/server/mock/ward-directory";
import { FreshOnNavigation } from "@/modules/shared/client/forms";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

type Props = PageProps<"/[locale]/front-office/admissions/new">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admissions.admit");
  return { title: t("meta.title") };
}

export default async function AdmitPatientPage({ searchParams }: Props) {
  const t = await getTranslations("admissions.admit");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Link href={admissionPaths.board} className={cn(buttonVariants({ variant: "outline" }))}>
          {t("cancel")}
        </Link>
      </header>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: Props["searchParams"] }) {
  await requirePermission("front-office-admissions:read");

  const { bed } = await searchParams;
  const { wards, doctors } = getWardDirectory();
  // Only a bed that exists and is free can arrive chosen.
  const bedId = placedBeds(wards).find((place) => place.bed.id === bed && place.bed.state === "free")?.bed.id ?? "";

  return (
    // A new visit starts with nothing selected.
    <FreshOnNavigation resetKey={bedId}>
      <AdmissionWorkspace wards={wards} doctors={doctors} initialBedId={bedId} now={new Date().toISOString()} />
    </FreshOnNavigation>
  );
}
