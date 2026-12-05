"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { useDeactivationGuard } from "@/modules/shared/client/hierarchy";
import { OrganizationUpdateSchema, type Organization } from "../../../entities/organization";
import type { updateOrganizationAction } from "../../../server/actions/organizations";
import { OrganizationFormFields } from "./organization-form-fields";

/** Edit form: the same fields as create, filled with the stored organization. The action comes from the page as a prop. */
export function EditOrganizationForm({ action, organization, listHref = "/administration/organizations" }: { action: typeof updateOrganizationAction; organization: Organization; listHref?: string }) {
  const t = useTranslations("administration.organizations.edit");
  const d = useTranslations("administration.organizations.dependencies");
  const router = useRouter();
  // Switching an organization off while others depend on it is explained here (and refused by the server).
  const guard = useDeactivationGuard({
    endpoint: `/api/administration/organizations/${organization.id}/dependencies`,
    title: d("titleDeactivate", { name: organization.name }),
    description: d("descriptionDeactivate"),
    kindLabel: (kind, total) => d(`kinds.${kind as "child" | "service" | "location" | "role"}`, { count: total }),
  });
  // `lastUpdated` is the server's, not something the form edits.
  const [values] = useState(() => ({ ...organization, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, OrganizationUpdateSchema, {
    defaultValues: values,
    onSuccess: (saved) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: saved.name }) });
      router.push(listHref);
      router.refresh();
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void guard.run(organization.active && !form.getValues("active"), () => void handleSubmitWithAction(event));
      }}
      noValidate className="flex flex-col gap-6" aria-busy={isPending || guard.checking}>
      <FormServerError error={serverError} />
      <OrganizationFormFields form={form as never} serverError={serverError} selfReference={`Organization/${organization.id}`} />
      <FormActions isPending={isPending || guard.checking} submit={t("submit")} submitting={t("submitting")} cancel={t("cancel")} cancelHref={listHref} />
      {guard.dialog}
    </form>
  );
}
