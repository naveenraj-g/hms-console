"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { PractitionerFormSchema, emptyPractitionerForm } from "../../../entities/practitioner";
import type { createPractitionerAction } from "../../../server/actions/practitioners";
import { PractitionerFormFields } from "./practitioner-form-fields";

/** Create form. The action comes from the page as a prop, so this client file never imports server code. */
export function CreatePractitionerForm({ action }: { action: typeof createPractitionerAction }) {
  const t = useTranslations("administration.practitioners.create");
  const router = useRouter();
  // Created once: a new object on every render would look like changed defaults to the form library.
  const [defaults] = useState(emptyPractitionerForm);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, PractitionerFormSchema, {
    defaultValues: defaults,
    onSuccess: (created) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: created.label }) });
      router.push("/administration/practitioners");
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
