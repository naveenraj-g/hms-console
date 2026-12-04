"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { PractitionerRoleUpdateSchema, type PractitionerRole } from "../../../entities/practitioner-role";
import type { updatePractitionerRoleAction } from "../../../server/actions/practitioner-roles";
import { PractitionerRoleFormFields } from "./practitioner-role-form-fields";

/** Edit form: the same fields as create, filled with the stored role. The action comes from the page as a prop. */
export function EditPractitionerRoleForm({ action, practitionerRole }: { action: typeof updatePractitionerRoleAction; practitionerRole: PractitionerRole }) {
  const t = useTranslations("administration.practitionerRoles.edit");
  const router = useRouter();
  // `lastUpdated` is the server's, not something the form edits.
  const [values] = useState(() => ({ ...practitionerRole, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, PractitionerRoleUpdateSchema, {
    defaultValues: values,
    onSuccess: (saved) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: saved.label }) });
      router.push("/administration/practitioner-roles");
      router.refresh();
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
