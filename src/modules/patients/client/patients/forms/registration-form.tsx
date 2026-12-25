"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormActions, FormCode, FormInput, FormSelect, FormServerError, FormTextarea, useActionForm } from "@/modules/shared/client/forms";
import { patientPaths } from "../../../entities/paths";
import { PHONE_CODES, PatientRegistrationSchema, emptyRegistration } from "../../../entities/registration";
import type { createPatientRegistrationAction } from "../../../server/actions/patients";

/**
 * The short registration form of the front desk: who the patient is, how to reach them, where they live. Everything
 * else about a patient can be added later in the detailed form. After saving it opens the booking screen with the new patient chosen.
 */
export function PatientRegistrationForm({ action }: { action: typeof createPatientRegistrationAction }) {
  const t = useTranslations("patients.patients.registration");
  const tc = useTranslations("patients.patients.create");
  const router = useRouter();
  const [defaults] = useState(emptyRegistration);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, PatientRegistrationSchema, {
    defaultValues: defaults,
    onSuccess: (created) => {
      toast.add({ type: "success", title: tc("saved"), description: tc("savedDetail", { name: created.label }) });
      router.push(patientPaths.bookAppointment(created.id));
    },
  });
  const { control } = form;

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-4" aria-busy={isPending}>
      <FormServerError error={serverError} />

      {/* One compact grid (6 columns from "sm" up) so the whole form fits a laptop screen without scrolling. */}
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-6">
        <FormInput control={control} name="name" label={t("name")} placeholder={t("namePlaceholder")} className="sm:col-span-3" />
        <FormInput control={control} name="fatherName" label={t("fatherName")} className="sm:col-span-3" />
        <FormCode control={control} name="gender" label={t("gender")} resource="Patient" field="gender" className="sm:col-span-2" />
        <FormInput control={control} name="age" type="number" label={t("age")} placeholder={t("agePlaceholder")} className="sm:col-span-1" />
        <FormSelect control={control} name="phoneCode" label={t("phoneCode")} className="sm:col-span-1">
          {PHONE_CODES.map((code) => (
            <NativeSelectOption key={code} value={code}>
              {code}
            </NativeSelectOption>
          ))}
        </FormSelect>
        <FormInput control={control} name="phone" type="tel" label={t("phone")} placeholder={t("phonePlaceholder")} className="sm:col-span-2" />
        <FormInput control={control} name="email" type="email" label={t("email")} placeholder={t("emailPlaceholder")} className="sm:col-span-6" />
        <FormTextarea control={control} name="addressLine" label={t("addressLine")} rows={2} className="sm:col-span-6" />
        <FormInput control={control} name="city" label={t("city")} className="sm:col-span-2" />
        <FormInput control={control} name="state" label={t("state")} className="sm:col-span-2" />
        <FormInput control={control} name="postalCode" label={t("postalCode")} className="sm:col-span-2" />
      </div>

      <FormActions isPending={isPending} submit={tc("submit")} submitting={tc("submitting")} cancel={tc("cancel")} cancelHref={patientPaths.list} />
    </form>
  );
}
