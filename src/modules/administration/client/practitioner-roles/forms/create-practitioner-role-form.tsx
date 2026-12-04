"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { PractitionerRoleFormSchema, emptyPractitionerRoleForm } from "../../../entities/practitioner-role";
import type { createPractitionerRoleAction } from "../../../server/actions/practitioner-roles";
import { PractitionerRoleFormFields } from "./practitioner-role-form-fields";

/** Create form. The action comes from the page as a prop, so this client file never imports server code. */
export function CreatePractitionerRoleForm({ action }: { action: typeof createPractitionerRoleAction }) {
  const t = useTranslations("administration.practitionerRoles.create");
  const router = useRouter();
  // Created once: a new object on every render would look like changed defaults to the form library.
  const [defaults] = useState(emptyPractitionerRoleForm);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, PractitionerRoleFormSchema, {
    defaultValues: defaults,
    onSuccess: (created) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: created.label }) });
      router.push("/administration/practitioner-roles");
    },
  });

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <PractitionerRoleFormFields form={form as never} serverError={serverError} />
      <FormActions isPending={isPending} submit={t("submit")} submitting={t("submitting")} cancel={t("cancel")} cancelHref="/administration/practitioner-roles" />
    </form>
  );
}
