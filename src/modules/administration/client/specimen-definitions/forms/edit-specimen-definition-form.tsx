"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { SpecimenDefinitionUpdateSchema, type SpecimenDefinition } from "../../../entities/specimen-definition";
import type { updateSpecimenDefinitionAction } from "../../../server/actions/specimen-definitions";
import { SpecimenDefinitionFormFields } from "./specimen-definition-form-fields";

/** Edit form: the same fields as create, filled with the stored specimen definition. */
export function EditSpecimenDefinitionForm({
  action,
  definition,
}: {
  action: typeof updateSpecimenDefinitionAction;
  definition: SpecimenDefinition;
}) {
  const t = useTranslations("administration.specimenDefinitions.edit");
  const router = useRouter();
  const [values] = useState(() => ({ ...definition, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    SpecimenDefinitionUpdateSchema,
    {
      defaultValues: values,
      onSuccess: (saved) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: saved.name }),
        });
        router.push("/administration/specimen-definitions");
        router.refresh();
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

