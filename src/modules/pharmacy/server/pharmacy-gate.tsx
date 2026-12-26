import "server-only";

import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { FormServerError } from "@/modules/shared/client/forms";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { getMeController } from "./interface-adapters/patients";

/**
 * Every pharmacy page goes through this after its permission check: it shows its content only to a user whose account is
 * linked to a Practitioner record (every charge and invoice names who made it). Call inside <Suspense>.
 */
export async function PharmacyGate({ children }: { children: () => ReactNode | Promise<ReactNode> }) {
  const result = await loadForPage(getMeController);
  if (result.error) return <FormServerError error={result.error} />;
  if (!result.data) {
    const t = await getTranslations("pharmacy.notLinked");
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <h2 className="font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>
    );
  }
  return children();
}
