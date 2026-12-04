"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { useDeactivationGuard } from "@/modules/shared/client/hierarchy";
import { LocationUpdateSchema, type Location } from "../../../entities/location";
import type { updateLocationAction } from "../../../server/actions/locations";
import { LocationFormFields } from "./location-form-fields";

/** Edit form: the same fields as create, filled with the stored location. The action comes from the page as a prop. */
export function EditLocationForm({ action, location }: { action: typeof updateLocationAction; location: Location }) {
  const t = useTranslations("administration.locations.edit");
  const d = useTranslations("administration.locations.dependencies");
  const router = useRouter();
  // Switching a location off while others depend on it (an occupied bed, locations inside it) is explained here (and refused by the server).
  const guard = useDeactivationGuard({
    endpoint: `/api/administration/locations/${location.id}/dependencies`,
    title: d("titleDeactivate", { name: location.name }),
    description: d("descriptionDeactivate"),
    kindLabel: (kind, total) => d(`kinds.${kind as "occupiedBed" | "child" | "service" | "schedule"}`, { count: total }),
  });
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
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void guard.run(location.status === "active" && form.getValues("status") !== "active", () => void handleSubmitWithAction(event));
      }}
      noValidate className="flex flex-col gap-6" aria-busy={isPending || guard.checking}>
      <FormServerError error={serverError} />
      <LocationFormFields form={form as never} serverError={serverError} selfReference={`Location/${location.id}`} />
      <FormActions isPending={isPending || guard.checking} submit={t("submit")} submitting={t("submitting")} cancel={t("cancel")} cancelHref="/administration/locations" />
      {guard.dialog}
    </form>
  );
}
