"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { OrganizationFormSchema, emptyOrganizationForm, type TOrganizationForm } from "../../../entities/organization";
import type { createOrganizationAction } from "../../../server/actions/organizations";
import { OrganizationFormFields } from "./organization-form-fields";

/**
 * Create form. The action comes from the page as a prop, so this client file never imports server code.
 * Errors: a mistake in a field shows on that field (checked in the browser first, then again on the server);
 * anything else, including the FHIR server's own refusal, shows above the form with a reference number.
 */
export function CreateOrganizationForm({ action, initial, listHref = "/administration/organizations" }: { action: typeof createOrganizationAction; initial?: Partial<TOrganizationForm>; listHref?: string }) {
  const t = useTranslations("administration.organizations.create");
  const router = useRouter();
  // Created once: a new object on every render would look like changed defaults to the form library.
  const [defaults] = useState(() => ({ ...emptyOrganizationForm(), ...initial }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, OrganizationFormSchema, {
    defaultValues: defaults,
    onSuccess: (created) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: created.name }) });
      router.push(listHref);
    },
  });

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <OrganizationFormFields form={form as never} serverError={serverError} />
      <FormActions isPending={isPending} submit={t("submit")} submitting={t("submitting")} cancel={t("cancel")} cancelHref={listHref} />
    </form>
  );
}
