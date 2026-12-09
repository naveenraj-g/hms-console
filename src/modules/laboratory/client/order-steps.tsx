"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { REJECTION_REASONS, type RejectionReason } from "../entities/bench";

/** Step one for a pathology test: the laboratory takes the order on, or declines it and says why. */
export function AcceptBar({ operator, onAccept, onDecline }: { operator: string; onAccept: (owner: string) => void; onDecline: (owner: string, reason: string) => void }) {
  const t = useTranslations("laboratory.bench.accept");
  const [owner, setOwner] = useState(operator);
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (declining) onDecline(owner, reason);
    else onAccept(owner);
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-lg border border-primary/40 bg-primary/5 p-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex min-w-48 flex-1 flex-col gap-1.5 text-sm font-medium">
          {t("owner")}
          <Input required value={owner} maxLength={80} onChange={(event) => setOwner(event.target.value)} className="bg-background font-normal" />
        </label>
        {declining ? null : (
          <>
            <Button type="button" variant="ghost" onClick={() => setDeclining(true)}>
              {t("decline")}
            </Button>
            <Button type="submit">{t("accept")}</Button>
          </>
        )}
      </div>
      {declining ? (
        <>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t("reason")}
            <Textarea
              required
              value={reason}
              maxLength={300}
              rows={2}
              placeholder={t("reasonHint")}
              onChange={(event) => setReason(event.target.value)}
              className="bg-background font-normal"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeclining(false)}>
              {t("back")}
            </Button>
            <Button type="submit" variant="destructive" disabled={!reason.trim() || !owner.trim()}>
              {t("confirmDecline")}
            </Button>
          </div>
        </>
      ) : null}
    </form>
  );
}

/** Refusing a sample that cannot be used. The reason goes on the specimen so the next person knows what to fix. */
export function RejectSample({ onReject }: { onReject: (reason: RejectionReason) => void }) {
  const t = useTranslations("laboratory.bench.rejectSample");
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<RejectionReason | "">("");

  if (!open) {
    return (
      <Button type="button" variant="ghost" size="sm" className="self-start text-destructive" onClick={() => setOpen(true)}>
        {t("open")}
      </Button>
    );
  }
  return (
    <form
      className="flex flex-wrap items-end gap-3 rounded-lg border border-destructive/40 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (reason) onReject(reason);
      }}
    >
      <label className="flex min-w-48 flex-1 flex-col gap-1.5 text-sm font-medium">
        {t("reason")}
        <NativeSelect required value={reason} onChange={(event) => setReason(event.target.value as RejectionReason)}>
          <NativeSelectOption value="">{t("choose")}</NativeSelectOption>
          {(Object.keys(REJECTION_REASONS) as RejectionReason[]).map((key) => (
            <NativeSelectOption key={key} value={key}>
              {t(`reasons.${key}`)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </label>
      <Button type="button" variant="outline" onClick={() => setOpen(false)}>
        {t("back")}
      </Button>
      <Button type="submit" variant="destructive" disabled={!reason}>
        {t("confirm")}
      </Button>
    </form>
  );
}
