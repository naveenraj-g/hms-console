import type { Metadata } from "next";
import { Suspense } from "react";
import { BedDoubleIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { BedBoard } from "@/modules/admissions/client/bed-board";
import { admissionPaths } from "@/modules/admissions/entities/paths";
import { getWardDirectory } from "@/modules/admissions/server/mock/ward-directory";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("admissions.board");
  return { title: t("meta.title") };
}

/** Inpatient admissions start from the beds, not from the patient list. */
export default async function AdmissionsPage() {
  const t = await getTranslations("admissions.board");

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold">{t("title")}</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
        </div>
        <Link href={admissionPaths.admit()} className={cn(buttonVariants())}>
          <BedDoubleIcon className="size-4" aria-hidden="true" />
          {t("admit")}
        </Link>
      </header>

      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <Board />
      </Suspense>
    </div>
  );
}

async function Board() {
  await requirePermission("front-office-admissions:read");
  return <BedBoard wards={getWardDirectory().wards} now={new Date().toISOString()} />;
}
