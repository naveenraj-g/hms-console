"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { ActivityDefinitionFormSchema, emptyActivityDefinitionForm } from "../../../entities/activity-definition";
import type { createActivityDefinitionAction } from "../../../server/actions/activity-definitions";
import { ActivityDefinitionFormFields } from "./activity-definition-form-fields";

/** Create form. The action comes from the page as a prop, so this client file never imports server code. */
export function CreateActivityDefinitionForm({
  action,
}: {
  action: typeof createActivityDefinitionAction;
}) {
  const t = useTranslations("administration.activityDefinitions.create");
  const router = useRouter();
  const [defaults] = useState(emptyActivityDefinitionForm);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    ActivityDefinitionFormSchema,
    {
      defaultValues: defaults,
      onSuccess: (created) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: created.name }),
        });
        router.push("/administration/activity-definitions");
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
