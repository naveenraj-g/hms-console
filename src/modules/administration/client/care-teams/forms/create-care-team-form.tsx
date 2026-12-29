"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { CareTeamFormSchema, emptyCareTeamForm } from "../../../entities/care-team";
import type { createCareTeamAction } from "../../../server/actions/care-teams";
import { CareTeamFormFields } from "./care-team-form-fields";

/** Create form. The action comes from the page as a prop, so this client file never imports server code. */
export function CreateCareTeamForm({ action }: { action: typeof createCareTeamAction }) {
  const t = useTranslations("administration.careTeams.create");
  const router = useRouter();
  const [defaults] = useState(emptyCareTeamForm);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(
    action,
    CareTeamFormSchema,
    {
      defaultValues: defaults,
      onSuccess: (created) => {
        toast.add({
          type: "success",
          title: t("saved"),
          description: t("savedDetail", { name: created.name }),
        });
        router.push("/administration/care-teams");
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
