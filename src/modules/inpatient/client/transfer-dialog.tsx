"use client";

import { ArrowRightLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { StayPlaceField } from "@/modules/shared/client/admission/stay-place-field";
import { FormServerError, useActionForm } from "@/modules/shared/client/forms";
import { TransferAdmissionSchema } from "@/modules/shared/entities/admission";
import type { transferAdmissionAction } from "../server/actions/admissions";

/** What the dialog needs to know about the stay being moved. */
export interface TransferStay {
  encounterId: string;
  patientName: string;
  /** Where the patient is now. */
  placeName: string;
}

/**
 * Moves a patient who is in the hospital to another bed or room: the same place picker as admitting. The new place is
 * taken and the old one freed. Opened from the admissions list and from the bed board.
 */
export function TransferDialog({ stay, action, onClose }: { stay: TransferStay; action: typeof transferAdmissionAction; onClose: () => void }) {
  const t = useTranslations("inpatient.stays");
  const router = useRouter();
  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, TransferAdmissionSchema, {
    defaultValues: { encounterId: stay.encounterId, placeId: "" },
    onSuccess: () => {
      toast.add({ type: "success", title: t("done.transfer") });
      onClose();
      router.refresh();
    },
  });

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("dialog.transfer.title", { name: stay.patientName })}</DialogTitle>
          <DialogDescription>{t("dialog.transfer.description", { place: stay.placeName })}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-4">
          <FormServerError error={serverError} />
          <StayPlaceField control={form.control} name="placeId" label={t("dialog.transfer.place")} description={t("dialog.transfer.placeHint")} />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              {t("dialog.back")}
            </Button>
            <Button type="submit" disabled={isPending}>
              <ArrowRightLeftIcon aria-hidden="true" />
              {isPending ? t("working") : t("dialog.transfer.confirm")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
