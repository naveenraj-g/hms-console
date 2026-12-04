"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { HealthcareServiceFormSchema, emptyHealthcareServiceForm } from "../../../entities/healthcare-service";
import type { createHealthcareServiceAction } from "../../../server/actions/create-healthcare-service.action";
import { HealthcareServiceFormFields } from "./healthcare-service-form-fields";

/** Create form. The action comes from the page as a prop, so this client file never imports server code. */
export function CreateHealthcareServiceForm({ action }: { action: typeof createHealthcareServiceAction }) {
  const t = useTranslations("administration.healthcareServices.create");
  const router = useRouter();
  // Created once: a new object on every render would look like changed defaults to the form library.
  const [defaults] = useState(emptyHealthcareServiceForm);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, HealthcareServiceFormSchema, {
    defaultValues: defaults,
    onSuccess: (created) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: created.name }) });
      router.push("/administration/healthcare-services");
    },
  });

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <HealthcareServiceFormFields form={form as never} serverError={serverError} />
      <FormActions isPending={isPending} submit={t("submit")} submitting={t("submitting")} cancel={t("cancel")} cancelHref="/administration/healthcare-services" />
    </form>
  );
}
