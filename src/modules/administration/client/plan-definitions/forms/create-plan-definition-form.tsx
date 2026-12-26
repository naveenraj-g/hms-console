"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { PlanDefinitionFormSchema, emptyPlanDefinitionForm } from "../../../entities/plan-definition";
import type { createPlanDefinitionAction } from "../../../server/actions/plan-definitions";
import { PlanDefinitionFormFields } from "./plan-definition-form-fields";

/** Create form. The action comes from the page as a prop, so this client file never imports server code. */
export function CreatePlanDefinitionForm({ action }: { action: typeof createPlanDefinitionAction }) {
  const t = useTranslations("administration.planDefinitions.create");
  const router = useRouter();
  const [defaults] = useState(emptyPlanDefinitionForm);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    PlanDefinitionFormSchema,
    {
      defaultValues: defaults,
      onSuccess: (created) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: created.name }),
        });
        router.push("/administration/plan-definitions");
      },
    },
  );

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <PlanDefinitionFormFields form={form as never} serverError={serverError} />
      <FormActions
        isPending={isPending}
        submit={t("submit")}
        submitting={t("submitting")}
        cancel={t("cancel")}
        cancelHref="/administration/plan-definitions"
      />
    </form>
  );
}
