"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { HealthcareServiceUpdateSchema, type HealthcareService } from "../../../entities/healthcare-service";
import type { updateHealthcareServiceAction } from "../../../server/actions/update-healthcare-service.action";
import { HealthcareServiceFormFields } from "./healthcare-service-form-fields";

/** Edit form: the same fields as create, filled with the stored service. The action comes from the page as a prop. */
export function EditHealthcareServiceForm({ action, service }: { action: typeof updateHealthcareServiceAction; service: HealthcareService }) {
  const t = useTranslations("administration.healthcareServices.edit");
  const router = useRouter();
  // `lastUpdated` is the server's, not something the form edits.
  const [values] = useState(() => ({ ...service, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, HealthcareServiceUpdateSchema, {
    defaultValues: values,
    onSuccess: (saved) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: saved.name }) });
      router.push("/administration/healthcare-services");
      router.refresh();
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
