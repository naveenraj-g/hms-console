"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { FileDropzone, type FileUploads } from "@/modules/shared/client/filenest";
import type { TReferral } from "../../entities/referral";

/** What the desk fills in for a referral, kept by the booking screen (the letter's files are in `uploads`). */
export type ReferralDraft = Pick<TReferral, "referrerName" | "specialty" | "clinic" | "reason">;

/**
 * "Referred by another doctor": the outside doctor's name, specialty and clinic, why they sent the patient, and the
 * letter (scanned or uploaded). Off by default. The referring doctor has no record of their own here; the server
 * keeps these texts inside the referral.
 */
export function ReferralSection({
  enabled,
  onEnabledChange,
  draft,
  onDraftChange,
  nameMissing,
  uploads,
  disabled,
}: {
  enabled: boolean;
  onEnabledChange: (value: boolean) => void;
  draft: ReferralDraft;
  onDraftChange: (value: ReferralDraft) => void;
  nameMissing: boolean;
  /** Absent when file storage is not set up: the referral is then saved without a letter. */
  uploads: FileUploads | null;
  disabled?: boolean;
}) {
  const t = useTranslations("scheduling.appointments.book.walkIn.referral");
  const id = useId();
  const set = (key: keyof ReferralDraft) => (event: { target: { value: string } }) => onDraftChange({ ...draft, [key]: event.target.value });

  return (
    <fieldset className="flex flex-col gap-4 rounded-lg border p-3" disabled={disabled}>
      <legend className="sr-only">{t("title")}</legend>
      <label htmlFor={`${id}-on`} className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
        <span className="flex flex-col">
          {t("toggle")}
          <span className="text-xs font-normal text-muted-foreground">{t("toggleHelp")}</span>
        </span>
        <Switch id={`${id}-on`} checked={enabled} onCheckedChange={onEnabledChange} />
      </label>

      {enabled ? (
        <>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t("name")}
            <Input
              value={draft.referrerName}
              maxLength={120}
              placeholder={t("namePlaceholder")}
              aria-invalid={nameMissing}
              onChange={set("referrerName")}
              className="font-normal"
            />
            {nameMissing ? (
              <span role="alert" className="text-sm font-normal text-destructive">
                {t("nameRequired")}
              </span>
            ) : null}
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t("specialty")}
              <Input value={draft.specialty} maxLength={80} placeholder={t("specialtyPlaceholder")} onChange={set("specialty")} className="font-normal" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t("clinic")}
              <Input value={draft.clinic} maxLength={120} placeholder={t("clinicPlaceholder")} onChange={set("clinic")} className="font-normal" />
            </label>
          </div>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t("reason")}
            <Textarea value={draft.reason} maxLength={300} placeholder={t("reasonPlaceholder")} onChange={set("reason")} className="font-normal" />
          </label>
          {uploads ? (
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium">{t("letter")}</span>
              <p className="text-xs text-muted-foreground">{t("letterHelp")}</p>
              <FileDropzone uploads={uploads} disabled={disabled} />
            </div>
          ) : null}
        </>
      ) : null}
    </fieldset>
  );
}
