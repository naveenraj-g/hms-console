"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { CareTeamUpdateSchema, type CareTeam } from "../../../entities/care-team";
import type { updateCareTeamAction } from "../../../server/actions/care-teams";
import { CareTeamFormFields } from "./care-team-form-fields";

/** Edit form: the same fields as create, filled with the stored care team. */
export function EditCareTeamForm({
  action,
  careTeam,
}: {
  action: typeof updateCareTeamAction;
  careTeam: CareTeam;
}) {
  const t = useTranslations("administration.careTeams.edit");
  const router = useRouter();
  const [values] = useState(() => ({ ...careTeam, lastUpdated: undefined }));

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    CareTeamUpdateSchema,
    {
      defaultValues: values,
      onSuccess: (saved) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: saved.name }),
        });
        router.push("/administration/care-teams");
        router.refresh();
      },
    },
  );

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      <FormServerError error={serverError} />
      <CareTeamFormFields form={form as never} serverError={serverError} />
      <FormActions
        isPending={isPending}
        submit={t("submit")}
        submitting={t("submitting")}
        cancel={t("cancel")}
        cancelHref="/administration/care-teams"
      />
    </form>
  );
}
