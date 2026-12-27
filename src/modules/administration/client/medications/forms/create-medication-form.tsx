"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { MedicationFormSchema, emptyMedicationForm } from "../../../entities/medication";
import type { createMedicationAction } from "../../../server/actions/medications";
import { MedicationFormFields } from "./medication-form-fields";

/** Create form. The action comes from the page as a prop, so this client file never imports server code. */
export function CreateMedicationForm({ action }: { action: typeof createMedicationAction }) {
  const t = useTranslations("administration.medications.create");
  const router = useRouter();
  const [defaults] = useState(emptyMedicationForm);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    MedicationFormSchema,
    {
      defaultValues: defaults,
      onSuccess: (created) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: created.name }),
        });
        router.push("/administration/medications");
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
