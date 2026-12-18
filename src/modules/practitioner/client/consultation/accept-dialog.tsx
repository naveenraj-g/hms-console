"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

/** Asks before the note goes to the patient record. From the second time on, a reason for the change is required. */
export function AcceptDialog({
  open,
  amending,
  empty,
  busy,
  error,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  /** The note is already in the record; this saves a new version. */
  amending: boolean;
  empty: boolean;
  busy: boolean;
  error: string | null;
  onOpenChange: (open: boolean) => void;
  onConfirm: (reason: string) => void;
}) {
  const t = useTranslations("practitioner.consultation.accept");
  const [reason, setReason] = useState("");
  const needsReason = amending && reason.trim() === "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{amending ? t("titleAmend") : t("title")}</DialogTitle>
          <DialogDescription>{amending ? t("descriptionAmend") : t("description")}</DialogDescription>
        </DialogHeader>
        {empty ? <p className="text-sm font-medium">{t("empty")}</p> : null}
        {amending ? (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="accept-reason" className="text-sm font-medium">
              {t("reason")}
            </label>
            <Textarea id="accept-reason" rows={2} value={reason} onChange={(event) => setReason(event.target.value)} aria-describedby="accept-reason-help" />
            <p id="accept-reason-help" className="text-xs text-muted-foreground">
              {t("reasonHelp")}
            </p>
          </div>
        ) : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            {t("back")}
          </Button>
          <Button type="button" disabled={busy || empty || needsReason} onClick={() => onConfirm(reason.trim())}>
            {busy ? t("saving") : t("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
