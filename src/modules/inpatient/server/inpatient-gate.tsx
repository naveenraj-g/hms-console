import "server-only";

import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { FormServerError } from "@/modules/shared/client/forms";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import { getMeController } from "./interface-adapters/patients";

/**
 * Every page of the Inpatient app goes through this after its permission check: it shows its content only to a user whose
 * account is linked to a Practitioner record (the coordinator). Only the link is checked, not the role: who may open the
 * app is the permission check's job (IAM roles). Call inside <Suspense>.
 */
export async function InpatientGate({ children }: { children: () => ReactNode | Promise<ReactNode> }) {
  const result = await loadForPage(getMeController);
  if (result.error) return <FormServerError error={result.error} />;
  if (!result.data) {
    const t = await getTranslations("inpatient.notLinked");
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <h2 className="font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>
    );
  }
  return children();
}
