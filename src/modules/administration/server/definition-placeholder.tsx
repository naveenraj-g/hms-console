import { Suspense, type ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { requirePermission } from "@/modules/shared/server/auth/require-permission";

export type DefinitionKind = "activity" | "specimen" | "observation" | "charge" | "plan";

/** The menu key of each page: the same keys `bezs-iam/scripts/seed-administration-menu.ts` creates. */
const PERMISSION: Record<DefinitionKind, string> = {
  activity: "administration-activity-definitions:read",
  specimen: "administration-specimen-definitions:read",
  observation: "administration-observation-definitions:read",
  charge: "administration-charge-item-definitions:read",
  plan: "administration-plan-definitions:read",
};

/**
 * Stand-in page for a definitions screen (prices, care protocols, ...) until its list and
 * forms are built. It already checks the page's menu permission, so the route is private like the final one.
 */
export function DefinitionPlaceholder({ kind }: { kind: DefinitionKind }) {
  return (
    <Suspense>
      <Guarded kind={kind} />
    </Suspense>
  );
}

async function Guarded({ kind }: { kind: DefinitionKind }): Promise<ReactNode> {
  await requirePermission(PERMISSION[kind]);
  const t = await getTranslations("administration.definitions");

  return (
    <div className="flex w-full flex-col gap-6 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{t(`${kind}.title`)}</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">{t(`${kind}.intro`)}</p>
      </header>
      <p className="rounded-lg border border-dashed p-6 text-sm text-muted-foreground">{t("comingSoon")}</p>
    </div>
  );
}
