import "server-only";

import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { FormServerError } from "@/modules/shared/client/forms";
import { loadForPage } from "@/modules/shared/server/errors/page-query";
import type { Doctor } from "./domain/visits.service";
import { getMeController } from "./interface-adapters/visits";

/**
 * Every page of the Practitioner app goes through this after its permission check: it shows its content only to a
 * user who is linked to a practitioner record, and hands that record to it. Call inside <Suspense>.
 */
export async function PractitionerGate({ children }: { children: (doctor: Doctor) => ReactNode | Promise<ReactNode> }) {
  const result = await loadForPage(getMeController);
  if (result.error) return <FormServerError error={result.error} />;
  if (!result.data) {
    const t = await getTranslations("practitioner.worklist.notLinked");
    return (
      <div className="rounded-xl border bg-card p-8 text-center">
        <h2 className="font-semibold">{t("title")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
      </div>
    );
  }
  return children(result.data);
}
