"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { DeviceDefinitionUpdateSchema, type DeviceDefinition } from "../../../entities/device-definition";
import type { updateDeviceDefinitionAction } from "../../../server/actions/device-definitions";
import { DeviceDefinitionFormFields } from "./device-definition-form-fields";

/** Edit form: the same fields as create, filled with the stored device definition. */
export function EditDeviceDefinitionForm({
  action,
  definition,
}: {
  action: typeof updateDeviceDefinitionAction;
  definition: DeviceDefinition;
}) {
  const t = useTranslations("administration.deviceDefinitions.edit");
  const router = useRouter();
  const [values] = useState(() => ({ ...definition, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    DeviceDefinitionUpdateSchema,
    {
      defaultValues: values,
      onSuccess: (saved) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: saved.name }),
        });
        router.push("/administration/device-definitions");
        router.refresh();
      },
    },
  );

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <DeviceDefinitionFormFields form={form as never} serverError={serverError} />
      <FormActions
        isPending={isPending}
        submit={t("submit")}
        submitting={t("submitting")}
        cancel={t("cancel")}
        cancelHref="/administration/device-definitions"
      />
    </form>
  );
}
