"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { ActivityDefinitionUpdateSchema, type ActivityDefinition } from "../../../entities/activity-definition";
import type { updateActivityDefinitionAction } from "../../../server/actions/activity-definitions";
import { ActivityDefinitionFormFields } from "./activity-definition-form-fields";

/** Edit form: the same fields as create, filled with the stored activity definition. */
export function EditActivityDefinitionForm({
  action,
  definition,
}: {
  action: typeof updateActivityDefinitionAction;
  definition: ActivityDefinition;
}) {
  const t = useTranslations("administration.activityDefinitions.edit");
  const router = useRouter();
  const [values] = useState(() => ({ ...definition, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    ActivityDefinitionUpdateSchema,
    {
      defaultValues: values,
      onSuccess: (saved) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: saved.name }),
        });
        router.push("/administration/activity-definitions");
        router.refresh();
      },
    },
  );

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <ActivityDefinitionFormFields form={form as never} serverError={serverError} />
      <FormActions
        isPending={isPending}
        submit={t("submit")}
        submitting={t("submitting")}
        cancel={t("cancel")}
        cancelHref="/administration/activity-definitions"
      />
    </form>
  );
}
