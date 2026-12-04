"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { LocationUpdateSchema, type Location } from "../../../entities/location";
import type { updateLocationAction } from "../../../server/actions/update-location.action";
import { LocationFormFields } from "./location-form-fields";

/** Edit form: the same fields as create, filled with the stored location. The action comes from the page as a prop. */
export function EditLocationForm({ action, location }: { action: typeof updateLocationAction; location: Location }) {
  const t = useTranslations("administration.locations.edit");
  const router = useRouter();
  // `lastUpdated` is the server's, not something the form edits.
  const [values] = useState(() => ({ ...location, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, LocationUpdateSchema, {
    defaultValues: values,
    onSuccess: (saved) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: saved.name }) });
      router.push("/administration/locations");
      router.refresh();
    },
  });

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <LocationFormFields form={form as never} serverError={serverError} selfReference={`Location/${location.id}`} />
      <FormActions isPending={isPending} submit={t("submit")} submitting={t("submitting")} cancel={t("cancel")} cancelHref="/administration/locations" />
    </form>
  );
}
