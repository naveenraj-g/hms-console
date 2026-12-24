"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import {
  ObservationDefinitionUpdateSchema,
  type ObservationDefinition,
} from "../../../entities/observation-definition";
import type { updateObservationDefinitionAction } from "../../../server/actions/observation-definitions";
import { ObservationDefinitionFormFields } from "./observation-definition-form-fields";

/** Edit form: the same fields as create, filled with the stored definition. */
export function EditObservationDefinitionForm({
  action,
  definition,
}: {
  action: typeof updateObservationDefinitionAction;
  definition: ObservationDefinition;
}) {
  const t = useTranslations("administration.observationDefinitions.edit");
  const router = useRouter();
  const [values] = useState(() => ({ ...definition, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    ObservationDefinitionUpdateSchema,
    {
      defaultValues: values,
      onSuccess: (saved) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: saved.name }),
        });
        router.push("/administration/observation-definitions");
        router.refresh();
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
