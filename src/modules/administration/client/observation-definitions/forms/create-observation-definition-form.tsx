"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import {
  ObservationDefinitionFormSchema,
  emptyObservationDefinitionForm,
} from "../../../entities/observation-definition";
import type { createObservationDefinitionAction } from "../../../server/actions/observation-definitions";
import { ObservationDefinitionFormFields } from "./observation-definition-form-fields";

/** Create form. The action comes from the page as a prop, so this client file never imports server code. */
export function CreateObservationDefinitionForm({
  action,
}: {
  action: typeof createObservationDefinitionAction;
}) {
  const t = useTranslations("administration.observationDefinitions.create");
  const router = useRouter();
  const [defaults] = useState(emptyObservationDefinitionForm);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    ObservationDefinitionFormSchema,
    {
      defaultValues: defaults,
      onSuccess: (created) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: created.name }),
        });
        router.push("/administration/observation-definitions");
      },
    },
  );

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <ObservationDefinitionFormFields form={form as never} serverError={serverError} />
      <FormActions
        isPending={isPending}
        submit={t("submit")}
        submitting={t("submitting")}
        cancel={t("cancel")}
        cancelHref="/administration/observation-definitions"
      />
    </form>
  );
}
