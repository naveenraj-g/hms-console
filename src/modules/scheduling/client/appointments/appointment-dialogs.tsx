"use client";

import { useState, type ReactNode } from "react";
import { useAction } from "next-safe-action/hooks";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FormServerError } from "@/modules/shared/client/forms";
import type { ActionError } from "@/modules/shared/entities";
import { CANCEL_REASONS, VISIT_TYPES, type CancelReason, type VisitType } from "../../entities/booking/directory";
import type { changeAppointmentAction } from "../../server/actions/appointments";
import type { AppointmentItem } from "./appointment-parts";
import { useClinicFormat } from "./use-clinic-format";

/** The changes that need a form (edit, cancel), each in its own dialog. Render one only while it is open. */
type ChangeAction = typeof changeAppointmentAction;

function AppointmentDialog({ title, description, onClose, children, footer, error }: { title: string; description: string; onClose: () => void; children: ReactNode; footer: ReactNode; error: ActionError | null }) {
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="flex min-w-0 flex-col gap-4">
          {children}
          <FormServerError error={error} />
        </div>
        <DialogFooter>{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** "Dr. X, Wed 9 Dec, 10:00 am": which appointment is being changed. */
function useSummary(item: AppointmentItem) {
  const format = useClinicFormat();
  const date = item.start.slice(0, 10);
  return `${item.doctor}, ${format.shortDate(date)}, ${format.time(date, item.start.slice(11, 16))}`;
}

/** Runs the change action, then refreshes the page so the list shows the new state. */
function useChange(action: ChangeAction, done: string, onClose: () => void) {
  const router = useRouter();
  const [error, setError] = useState<ActionError | null>(null);
  const { execute, isPending } = useAction(action, {
    onSuccess: () => {
      toast.add({ type: "success", title: done });
      onClose();
      router.refresh();
    },
    onError: ({ error: failure }) => setError((failure.serverError as ActionError | undefined) ?? { code: "NETWORK" }),
  });
  return { execute, isPending, error };
}

const field = "flex flex-col gap-1.5 text-sm font-medium";

export function EditDetailsDialog({ item, action, onClose }: { item: AppointmentItem; action: ChangeAction; onClose: () => void }) {
  const t = useTranslations("scheduling.appointments.list");
  const tb = useTranslations("scheduling.appointments.book");
  const summary = useSummary(item);
  const [visitType, setVisitType] = useState<VisitType>(item.visitType);
  const [reason, setReason] = useState(item.reason);
  const { execute, isPending, error } = useChange(action, t("edit.done"), onClose);

  return (
    <AppointmentDialog
      title={t("edit.title")}
      description={summary}
      onClose={onClose}
      error={error}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          <Button type="button" disabled={isPending} onClick={() => execute({ change: "edit", id: item.id, visitType, reason })}>
            {t("edit.save")}
          </Button>
        </>
      }
    >
      <label className={field}>
        {tb("panel.visitType")}
        <NativeSelect value={visitType} className="w-full font-normal" onChange={(event) => setVisitType(event.target.value as VisitType)}>
          {VISIT_TYPES.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {tb(`visit.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      <label className={field}>
        {tb("panel.reason")}
        <Textarea value={reason} maxLength={300} placeholder={tb("panel.reasonPlaceholder")} className="font-normal" onChange={(event) => setReason(event.target.value)} />
      </label>
    </AppointmentDialog>
  );
}

export function CancelAppointmentDialog({ item, action, onClose }: { item: AppointmentItem; action: ChangeAction; onClose: () => void }) {
  const t = useTranslations("scheduling.appointments.list");
  const summary = useSummary(item);
  const [reason, setReason] = useState<CancelReason>("pat");
  const { execute, isPending, error } = useChange(action, t("cancel.done"), onClose);

  return (
    <AppointmentDialog
      title={t("cancel.title")}
      description={t("cancel.description", { appointment: summary })}
      onClose={onClose}
      error={error}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("cancel.keep")}
          </Button>
          <Button type="button" variant="destructive" disabled={isPending} onClick={() => execute({ change: "cancel", id: item.id, reason })}>
            {t("cancel.confirm")}
          </Button>
        </>
      }
    >
      <label className={field}>
        {t("cancel.reason")}
        <NativeSelect value={reason} className="w-full font-normal" onChange={(event) => setReason(event.target.value as CancelReason)}>
          {CANCEL_REASONS.map((value) => (
            <NativeSelectOption key={value} value={value}>
              {t(`cancel.reasons.${value}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
    </AppointmentDialog>
  );
}
