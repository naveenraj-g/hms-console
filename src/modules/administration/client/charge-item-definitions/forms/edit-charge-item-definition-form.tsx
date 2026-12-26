"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import {
  ChargeItemDefinitionUpdateSchema,
  type ChargeItemDefinition,
} from "../../../entities/charge-item-definition";
import type { updateChargeItemDefinitionAction } from "../../../server/actions/charge-item-definitions";
import { ChargeItemDefinitionFormFields } from "./charge-item-definition-form-fields";

/** Edit form: the same fields as create, filled with the stored charge item definition. */
export function EditChargeItemDefinitionForm({
  action,
  definition,
}: {
  action: typeof updateChargeItemDefinitionAction;
  definition: ChargeItemDefinition;
}) {
  const t = useTranslations("administration.chargeItemDefinitions.edit");
  const router = useRouter();
  const [values] = useState(() => ({ ...definition, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    ChargeItemDefinitionUpdateSchema,
    {
      defaultValues: values,
      onSuccess: (saved) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: saved.name }),
        });
        router.push("/administration/charge-item-definitions");
        router.refresh();
      },
    },
  );

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <ChargeItemDefinitionFormFields form={form as never} serverError={serverError} />
      <FormActions
        isPending={isPending}
        submit={t("submit")}
        submitting={t("submitting")}
        cancel={t("cancel")}
        cancelHref="/administration/charge-item-definitions"
      />
    </form>
  );
}

