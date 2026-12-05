"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { SingleInputActionFn } from "next-safe-action/hooks";
import type { z } from "zod";
import { toast } from "@/components/ui/toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRouter } from "@/i18n/navigation";
import type { ActionError } from "@/modules/shared/entities";
import type { TFhirJsonImport } from "@/modules/shared/entities/fhir";
import { FreshOnNavigation } from "../forms/fresh-on-navigation";
import { FhirJsonCreateForm } from "./fhir-json-create-form";

/**
 * The create page of a resource: its form, or a pasted FHIR R4 resource. Both stay mounted, so what was typed in one
 * is still there after a look at the other. The page (a Server Component) passes the form already built, so this
 * file never imports server code, and the action that creates from JSON as a prop.
 *
 * `example` is a small valid resource shown in the empty box. `successHref` is where to go after creating (`{id}` is
 * replaced by the new record's id, e.g. "/front-office/patients/{id}"); `cancelHref` is where Cancel goes.
 */
export function FhirCreateTabs<
  ServerError extends ActionError | undefined,
  Schema extends z.ZodType<TFhirJsonImport, TFhirJsonImport>,
  ShapedErrors,
  Data extends { id: string },
>({
  form,
  jsonAction,
  example,
  successHref,
  cancelHref,
  resetKey,
}: {
  form: ReactNode;
  jsonAction: SingleInputActionFn<ServerError, Schema, ShapedErrors, Data>;
  example: string;
  successHref: string;
  cancelHref: string;
  /** What this create page is for (for example the chosen parent): when it changes, both tabs start empty again. */
  resetKey?: string;
}) {
  const t = useTranslations("fhirForm.json");
  const router = useRouter();

  return (
    <FreshOnNavigation resetKey={resetKey}>
      <Tabs defaultValue="form">
        <TabsList variant="line" className="h-auto! w-full flex-wrap justify-start" aria-label={t("tabsLabel")}>
          <TabsTrigger value="form" className="h-auto! flex-none gap-2 py-1.5">
            {t("tabForm")}
          </TabsTrigger>
          <TabsTrigger value="json" className="h-auto! flex-none gap-2 py-1.5">
            {t("tabJson")}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="form" keepMounted className="pt-4">
          {form}
        </TabsContent>
        <TabsContent value="json" keepMounted className="pt-4">
          <FhirJsonCreateForm
            action={jsonAction}
            placeholder={example}
            submit={t("submit")}
            submitting={t("submitting")}
            cancel={t("cancel")}
            cancelHref={cancelHref}
            onSuccess={(created) => {
              toast.add({ type: "success", title: t("created") });
              router.push(successHref.replace("{id}", encodeURIComponent(created.id)));
            }}
          />
        </TabsContent>
      </Tabs>
    </FreshOnNavigation>
  );
}
