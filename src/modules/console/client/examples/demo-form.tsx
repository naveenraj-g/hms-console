"use client";

import { PlusIcon, Trash2Icon } from "lucide-react";
import { useFieldArray } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import { FormInput, FormSelect, FormServerError, FormTextarea, useActionForm } from "@/modules/shared/client/forms";
import { DEMO_OUTCOMES, DemoFormSchema } from "../../entities/demo-form";
import type { submitDemoForm } from "../../server/demo-form";

/**
 * Reference form: React Hook Form + the shared Zod schema + a server action, with every error shown
 * the same way (field errors on fields, the rest above the form). The action comes from the page as a
 * prop, so this client file never imports server code.
 */
export function DemoForm({ action }: { action: typeof submitDemoForm }) {
  const t = useTranslations("formDemo");

  const { form, handleSubmitWithAction, serverError, isPending, resetFormAndAction } = useActionForm(action, DemoFormSchema, {
    defaultValues: { name: "", email: "", contacts: [{ phone: "" }], note: "", outcome: "success" },
    onSuccess: (data) => {
      toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { name: data.name, count: data.contacts }) });
      resetFormAndAction();
    },
  });

  const contacts = useFieldArray({ control: form.control, name: "contacts" });

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex max-w-xl flex-col gap-5" aria-busy={isPending}>
      <FormServerError error={serverError} />

      <FormInput control={form.control} name="name" label={t("fields.name")} />
      <FormInput control={form.control} name="email" type="email" label={t("fields.email")} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium">{t("fields.contacts")}</legend>
        {contacts.fields.map((row, index) => (
          <div key={row.id} className="flex items-start gap-2">
            <FormInput
              className="flex-1"
              control={form.control}
              name={`contacts.${index}.phone`}
              type="tel"
              label={t("fields.phone", { number: index + 1 })}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mt-6"
              aria-label={t("fields.removeContact", { number: index + 1 })}
              disabled={contacts.fields.length === 1}
              onClick={() => contacts.remove(index)}
            >
              <Trash2Icon aria-hidden="true" />
            </Button>
          </div>
        ))}
        {/* An array-level error (for example "add at least 1") has no field of its own. */}
        {form.formState.errors.contacts?.root?.message ? (
          <p role="alert" className="text-sm text-destructive">
            {form.formState.errors.contacts.root.message}
          </p>
        ) : null}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="w-fit"
          disabled={contacts.fields.length >= 3}
          onClick={() => contacts.append({ phone: "" })}
        >
          <PlusIcon aria-hidden="true" />
          {t("fields.addContact")}
        </Button>
      </fieldset>

      <FormTextarea control={form.control} name="note" label={t("fields.note")} description={t("fields.noteHelp")} />

      <FormSelect control={form.control} name="outcome" label={t("fields.outcome")} description={t("fields.outcomeHelp")}>
        {DEMO_OUTCOMES.map((outcome) => (
          <NativeSelectOption key={outcome} value={outcome}>
            {t(`outcomes.${outcome}`)}
          </NativeSelectOption>
        ))}
      </FormSelect>

      <div className="flex gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? t("submitting") : t("submit")}
        </Button>
        <Button type="button" variant="ghost" disabled={isPending} onClick={resetFormAndAction}>
          {t("reset")}
        </Button>
      </div>
    </form>
  );
}
