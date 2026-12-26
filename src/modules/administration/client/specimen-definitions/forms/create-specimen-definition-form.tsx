"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import {
  SpecimenDefinitionFormSchema,
  emptySpecimenDefinitionForm,
} from "../../../entities/specimen-definition";
import type { createSpecimenDefinitionAction } from "../../../server/actions/specimen-definitions";
import { SpecimenDefinitionFormFields } from "./specimen-definition-form-fields";

/** Create form. The action comes from the page as a prop, so this client file never imports server code. */
export function CreateSpecimenDefinitionForm({
  action,
}: {
  action: typeof createSpecimenDefinitionAction;
}) {
  const t = useTranslations("administration.specimenDefinitions.create");
  const router = useRouter();
  const [defaults] = useState(emptySpecimenDefinitionForm);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    SpecimenDefinitionFormSchema,
    {
      defaultValues: defaults,
      onSuccess: (created) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: created.name }),
        });
        router.push("/administration/specimen-definitions");
      },
    },
  );

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <SpecimenDefinitionFormFields form={form as never} serverError={serverError} />
      <FormActions
        isPending={isPending}
        submit={t("submit")}
        submitting={t("submitting")}
        cancel={t("cancel")}
        cancelHref="/administration/specimen-definitions"
      />
    </form>
  );
}

