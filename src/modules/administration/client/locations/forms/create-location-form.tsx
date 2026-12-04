"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { LocationFormSchema, emptyLocationForm, type TLocationForm } from "../../../entities/location";
import type { createLocationAction } from "../../../server/actions/locations";
import { LocationFormFields } from "./location-form-fields";

/** Create form. The action comes from the page as a prop, so this client file never imports server code. */
export function CreateLocationForm({ action, initial }: { action: typeof createLocationAction; initial?: Partial<TLocationForm> }) {
  const t = useTranslations("administration.locations.create");
  const router = useRouter();
  // Created once: a new object on every render would look like changed defaults to the form library.
  const [defaults] = useState(() => ({ ...emptyLocationForm(), ...initial }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, LocationFormSchema, {
    defaultValues: defaults,
    onSuccess: (created) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: created.name }) });
      router.push("/administration/locations");
    },
  });

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <LocationFormFields form={form as never} serverError={serverError} />
      <FormActions isPending={isPending} submit={t("submit")} submitting={t("submitting")} cancel={t("cancel")} cancelHref="/administration/locations" />
    </form>
  );
}
