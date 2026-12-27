"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { MedicationUpdateSchema, type Medication } from "../../../entities/medication";
import type { updateMedicationAction } from "../../../server/actions/medications";
import { MedicationFormFields } from "./medication-form-fields";

/** Edit form: the same fields as create, filled with the stored medication. */
export function EditMedicationForm({
  action,
  medication,
}: {
  action: typeof updateMedicationAction;
  medication: Medication;
}) {
  const t = useTranslations("administration.medications.edit");
  const router = useRouter();
  const [values] = useState(() => ({ ...medication, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    MedicationUpdateSchema,
    {
      defaultValues: values,
      onSuccess: (saved) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: saved.name }),
        });
        router.push("/administration/medications");
        router.refresh();
      },
    },
  );

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <MedicationFormFields form={form as never} serverError={serverError} />
      <FormActions
        isPending={isPending}
        submit={t("submit")}
        submitting={t("submitting")}
        cancel={t("cancel")}
        cancelHref="/administration/medications"
      />
    </form>
  );
}
