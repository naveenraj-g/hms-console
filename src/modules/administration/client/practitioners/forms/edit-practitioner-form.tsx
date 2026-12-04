"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { PractitionerUpdateSchema, type Practitioner } from "../../../entities/practitioner";
import type { updatePractitionerAction } from "../../../server/actions/practitioners";
import { PractitionerFormFields } from "./practitioner-form-fields";

/** Edit form: the same fields as create, filled with the stored practitioner. The action comes from the page as a prop. */
export function EditPractitionerForm({ action, practitioner }: { action: typeof updatePractitionerAction; practitioner: Practitioner }) {
  const t = useTranslations("administration.practitioners.edit");
  const router = useRouter();
  // `lastUpdated` is the server's, not something the form edits.
  const [values] = useState(() => ({ ...practitioner, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, PractitionerUpdateSchema, {
    defaultValues: values,
    onSuccess: (saved) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: saved.label }) });
      router.push("/administration/practitioners");
      router.refresh();
    },
  });

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <PractitionerFormFields form={form as never} serverError={serverError} />
      <FormActions isPending={isPending} submit={t("submit")} submitting={t("submitting")} cancel={t("cancel")} cancelHref="/administration/practitioners" />
    </form>
  );
}
