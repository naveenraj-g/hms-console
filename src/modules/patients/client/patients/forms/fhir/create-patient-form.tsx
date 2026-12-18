"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { patientPathsIn, type PatientArea } from "../../../../entities/paths";
import { PatientFormSchema, emptyPatientForm } from "../../../../entities/patient";
import type { createPatientAction } from "../../../../server/actions/patients";
import { PatientFormFields } from "./patient-form-fields";

/** Create form. After saving, the user lands on the new patient's page, where records can be added. */
export function CreatePatientForm({ action, area = "frontOffice" }: { action: typeof createPatientAction; area?: PatientArea }) {
  const paths = patientPathsIn[area];
  const t = useTranslations("patients.patients.create");
  const router = useRouter();
  // Created once: a new object on every render would look like changed defaults to the form library.
  const [defaults] = useState(emptyPatientForm);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, PatientFormSchema, {
    defaultValues: defaults,
    onSuccess: (created) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: created.label }) });
      router.push(paths.view(created.id));
    },
  });

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <PatientFormFields form={form as never} serverError={serverError} />
      <FormActions isPending={isPending} submit={t("submit")} submitting={t("submitting")} cancel={t("cancel")} cancelHref={paths.list} />
    </form>
  );
}
