"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import {
  ChargeItemDefinitionFormSchema,
  emptyChargeItemDefinitionForm,
} from "../../../entities/charge-item-definition";
import type { createChargeItemDefinitionAction } from "../../../server/actions/charge-item-definitions";
import { ChargeItemDefinitionFormFields } from "./charge-item-definition-form-fields";

/** Create form. The action comes from the page as a prop, so this client file never imports server code. */
export function CreateChargeItemDefinitionForm({
  action,
}: {
  action: typeof createChargeItemDefinitionAction;
}) {
  const t = useTranslations("administration.chargeItemDefinitions.create");
  const router = useRouter();
  const [defaults] = useState(emptyChargeItemDefinitionForm);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    ChargeItemDefinitionFormSchema,
    {
      defaultValues: defaults,
      onSuccess: (created) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: created.name }),
        });
        router.push("/administration/charge-item-definitions");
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

