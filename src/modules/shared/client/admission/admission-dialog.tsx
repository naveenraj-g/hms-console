"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import type { SingleInputActionFn } from "next-safe-action/hooks";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelectOption } from "@/components/ui/native-select";
import { FormDateTime, FormSelect, FormServerError, FormTextarea, useActionForm } from "@/modules/shared/client/forms";
import { ADMISSION_MODES, AdmissionSchema, type AdmissionMode } from "@/modules/shared/entities/admission";
import type { ActionError } from "@/modules/shared/entities/errors";
import { StayPlaceField } from "./stay-place-field";

/** The server action the dialog calls: passed in by the page, so this shared file never imports a feature's server code. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AdmissionAction = SingleInputActionFn<ActionError | undefined, typeof AdmissionSchema, any, { id: string }>;

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  patient: { id: string; name: string };
  /** The visit the doctor is in; left out when the coordinator admits a patient directly. */
  appointmentId?: string;
  modes: readonly AdmissionMode[];
  action: AdmissionAction;
  onDone?: () => void;
}

/**
 * Admit a patient: choose the ward, room or bed, say when (optional) and why. The doctor's dialog offers only "planned" (the
 * coordinator admits the patient when they arrive); the coordinator's offers "planned" and "admitted now". Asking for a
 * stay does not move anyone: it writes an inpatient Encounter, `planned` or, for "now", `in-progress` with the bed taken.
 * The form lives inside the dialog's content, so it starts empty every time the dialog opens.
 */
export function AdmissionDialog(props: DialogProps) {
  const t = useTranslations("admission.dialog");
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("title", { name: props.patient.name })}</DialogTitle>
          <DialogDescription>{t(props.modes.length > 1 ? "descriptionCoordinator" : "descriptionDoctor")}</DialogDescription>
        </DialogHeader>
        <AdmissionForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function AdmissionForm({ onOpenChange, patient, appointmentId, modes, action, onDone }: DialogProps) {
  const t = useTranslations("admission.dialog");
  const defaultValues = useMemo(
    () => ({ patientId: patient.id, appointmentId: appointmentId ?? "", mode: modes[0] ?? ("planned" as AdmissionMode), placeId: "", plannedStart: "", plannedEnd: "", reason: "" }),
    [patient.id, appointmentId, modes],
  );
  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, AdmissionSchema, {
    defaultValues,
    onSuccess: () => {
      onOpenChange(false);
      onDone?.();
    },
  });
  const planned = form.watch("mode") === "planned";

  return (
    <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-4">
      <FormServerError error={serverError} />
      {modes.length > 1 ? (
        <FormSelect control={form.control} name="mode" label={t("mode.label")}>
          {ADMISSION_MODES.filter((value) => modes.includes(value)).map((value) => (
            <NativeSelectOption key={value} value={value}>
              {t(`mode.${value}`)}
            </NativeSelectOption>
          ))}
        </FormSelect>
      ) : null}
      <StayPlaceField control={form.control} name="placeId" label={t("place")} description={t("placeHint")} />
      {planned ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <FormDateTime control={form.control} name="plannedStart" label={t("plannedStart")} description={t("optional")} />
          <FormDateTime control={form.control} name="plannedEnd" label={t("plannedEnd")} description={t("optional")} />
        </div>
      ) : null}
      <FormTextarea control={form.control} name="reason" label={t("reason")} rows={3} />
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
          {t("cancel")}
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? t("saving") : t(planned ? "submitPlanned" : "submitNow")}
        </Button>
      </DialogFooter>
    </form>
  );
}
