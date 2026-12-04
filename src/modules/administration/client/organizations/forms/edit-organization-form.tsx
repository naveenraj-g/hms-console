"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { OrganizationUpdateSchema, type Organization } from "../../../entities/organization";
import type { updateOrganizationAction } from "../../../server/actions/update-organization.action";
import { OrganizationFormActions } from "./organization-form-actions";
import { OrganizationFormFields } from "./organization-form-fields";

/** Edit form: the same fields as create, filled with the stored organization. The action comes from the page as a prop. */
export function EditOrganizationForm({ action, organization }: { action: typeof updateOrganizationAction; organization: Organization }) {
  const t = useTranslations("administration.organizations.edit");
  const router = useRouter();
  // `lastUpdated` is the server's, not something the form edits.
  const [values] = useState(() => ({ ...organization, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, OrganizationUpdateSchema, {
    defaultValues: values,
    onSuccess: (saved) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: saved.name }) });
      router.push("/administration/organizations");
      router.refresh();
    },
  });

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <OrganizationFormFields form={form as never} serverError={serverError} selfReference={`Organization/${organization.id}`} />
      <OrganizationFormActions isPending={isPending} submit={t("submit")} submitting={t("submitting")} cancel={t("cancel")} />
    </form>
  );
}
