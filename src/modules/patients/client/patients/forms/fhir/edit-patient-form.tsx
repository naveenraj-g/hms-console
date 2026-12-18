"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { patientPathsIn, type PatientArea } from "../../../../entities/paths";
import { PatientUpdateSchema, type Patient } from "../../../../entities/patient";
import type { updatePatientAction } from "../../../../server/actions/patients";
import { PatientFormFields } from "./patient-form-fields";

/** Edit form: the same fields as create, filled with the stored patient. The action comes from the page as a prop. */
export function EditPatientForm({ action, patient, area = "frontOffice" }: { action: typeof updatePatientAction; patient: Patient; area?: PatientArea }) {
  const paths = patientPathsIn[area];
  const t = useTranslations("patients.patients.edit");
  const router = useRouter();
  // `lastUpdated` is the server's, not something the form edits.
  const [values] = useState(() => ({ ...patient, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, PatientUpdateSchema, {
    defaultValues: values,
    onSuccess: (saved) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: saved.label }) });
      router.push(paths.view(saved.id));
      router.refresh();
    },
  });

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <PatientFormFields form={form as never} serverError={serverError} />
      <FormActions isPending={isPending} submit={t("submit")} submitting={t("submitting")} cancel={t("cancel")} cancelHref={paths.view(patient.id)} />
    </form>
  );
}
