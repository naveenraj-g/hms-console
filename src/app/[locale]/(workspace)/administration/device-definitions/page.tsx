import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("administration.deviceDefinitions");
  return { title: t("meta.title") };
}

/**
 * Placeholder: the menu item and the permission exist, the screens do not. The list, create and edit pages
 * (DeviceDefinition) are built here by copying the care team resource, see CLAUDE.md "Adding a resource".
 */
export default function DeviceDefinitionsPage() {
  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <Suspense fallback={<Skeleton className="h-40 w-full" />}>
        <DeviceDefinitionsContent />
      </Suspense>
    </div>
  );
}

async function DeviceDefinitionsContent() {
  await requirePermission("administration-device-definitions:read");
  const t = await getTranslations("administration.deviceDefinitions");
  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t("intro")}</p>
      </header>
      <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{t("notBuilt")}</p>
    </>
  );
}
