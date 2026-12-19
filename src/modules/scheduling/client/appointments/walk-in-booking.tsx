"use client";

import { humanizeCode } from "@/modules/shared/entities/humanize";
import { useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { FileUploadProvider, useFileUploads, type FileUploads } from "@/modules/shared/client/filenest";
import { FormServerError } from "@/modules/shared/client/forms";
import type { ActionError } from "@/modules/shared/entities";
import type { FileRules } from "@/modules/shared/entities/files";
import { WALK_IN_STATUSES, type DoctorOption, type WalkInStatus } from "../../entities/appointment";
import { VISIT_TYPES, type VisitType } from "../../entities/booking/directory";
import type { bookWalkInAction } from "../../server/actions/appointments";
import { appointmentPaths } from "../../entities/paths";
import type { TReferral } from "../../entities/referral";
import { initials } from "./doctor-card";
import { ReferralSection, type ReferralDraft } from "./referral-section";

/**
 * The simple booking for a clinic where patients walk in and are seen one by one: no schedule and no slots. The
 * patient is already chosen; pick the doctor, keep or change the status (arrived) and type (walk-in), and book.
 * The start is the moment of booking. Specialty and category come from the doctor's role.
 */
/** What the referral letter needs to be uploaded and saved as a document. It comes from the page, because the upload belongs to another module. */
export interface ReferralUpload {
  fileConfig: { projectId: string; baseUrl: string };
  /** Where the browser asks for an upload token for this patient. */
  tokenUrl: string;
  rules: FileRules;
  /** Saves uploaded files as the patient's documents; answers one result per file. */
  save: (input: { patientId: string; fileIds: string[]; description: string }) => Promise<{
    data?: { fileId: string; filename: string; documentId?: string; error?: { code: string } }[];
    serverError?: unknown;
  }>;
}

interface WalkInProps {
  patient: { id: string; name: string };
  doctors: DoctorOption[];
  action: typeof bookWalkInAction;
  /** Absent when file storage is not set up: a referral can still be recorded, without the letter. */
  upload?: ReferralUpload;
}

export function WalkInBooking(props: WalkInProps) {
  const { upload } = props;
  if (!upload) return <WalkInForm {...props} uploads={null} />;
  return (
    // Keyed by patient: a different patient gets a fresh token and a fresh list of files.
    <FileUploadProvider key={props.patient.id} projectId={upload.fileConfig.projectId} baseUrl={upload.fileConfig.baseUrl} tokenUrl={upload.tokenUrl}>
      <WithUploads {...props} upload={upload} />
    </FileUploadProvider>
  );
}

function WithUploads(props: WalkInProps & { upload: ReferralUpload }) {
  const uploads = useFileUploads(props.upload.rules);
  return <WalkInForm {...props} uploads={uploads} />;
}

function WalkInForm({ patient, doctors, action, upload, uploads }: WalkInProps & { uploads: FileUploads | null }) {
  const t = useTranslations("scheduling.appointments.book");
  const router = useRouter();

  // The first doctor is selected from the start.
  const [doctorId, setDoctorId] = useState(() => doctors[0]?.id ?? "");
  const [status, setStatus] = useState<WalkInStatus>("arrived");
  const [visitType, setVisitType] = useState<VisitType>("WALKIN");
  const [reason, setReason] = useState("");
  const [referred, setReferred] = useState(false);
  const [draft, setDraft] = useState<ReferralDraft>({ referrerName: "", specialty: "", clinic: "", reason: "" });
  const [nameMissing, setNameMissing] = useState(false);
  // Letters already saved as documents: a second try after a failure does not save them twice.
  const [documentIds, setDocumentIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const doctor = doctors.find((item) => item.id === doctorId) ?? null;

  const [error, setError] = useState<ActionError | null>(null);
  const { execute, isPending } = useAction(action, {
    onSuccess: () => {
      toast.add({ type: "success", title: t("walkIn.booked"), description: t("walkIn.bookedDetail", { patient: patient.name, doctor: doctor?.name ?? "" }) });
      router.push(appointmentPaths.list);
    },
    onError: ({ error: failure }) => setError((failure.serverError as ActionError | undefined) ?? { code: "NETWORK" }),
  });

  /** Uploads the letter and saves it as the patient's documents. False when something failed (the screen then says what). */
  const saveLetter = async (): Promise<string[] | null> => {
    if (!uploads || !upload || uploads.items.length === 0) return documentIds;
    const stored = await uploads.uploadAll();
    // A file that did not upload shows its own problem in the list: stop, so the desk can retry or remove it.
    if (stored.length < uploads.items.length) return null;
    const result = await upload.save({ patientId: patient.id, fileIds: stored.map((file) => file.id), description: t("walkIn.referral.documentDescription") });
    const results = result.data ?? [];
    const saved = results.filter((item) => item.documentId);
    uploads.discard(saved.map((item) => item.fileId));
    const all = [...documentIds, ...saved.flatMap((item) => (item.documentId ? [item.documentId] : []))];
    setDocumentIds(all);
    if (result.serverError || saved.length < results.length || results.length === 0) {
      setError((result.serverError as ActionError | undefined) ?? { code: "INTERNAL" });
      return null;
    }
    return all;
  };

  const book = async () => {
    if (!doctor) return;
    setError(null);
    let referral: TReferral | undefined;
    if (referred) {
      if (!draft.referrerName.trim()) {
        setNameMissing(true);
        return;
      }
      setNameMissing(false);
      setSaving(true);
      try {
        const ids = await saveLetter();
        if (!ids) return;
        referral = { ...draft, documentIds: ids };
      } catch {
        setError({ code: "NETWORK" });
        return;
      } finally {
        setSaving(false);
      }
    }
    // The doctor is read again on the server: only the ids (and the typed referral) travel.
    execute({ patientId: patient.id, doctorId: doctor.id, status, visitType, reason, ...(referral ? { referral } : {}) });
  };

  return (
    <form
      className="grid gap-6 rounded-xl border bg-card p-4 sm:p-6 lg:h-[calc(100dvh-14.5rem)] lg:min-h-[28rem] lg:grid-cols-2"
      onSubmit={(event) => {
        event.preventDefault();
        book();
      }}
    >
      {/* Left: the patient, then the doctors (this list scrolls, the page does not). */}
      <div className="flex min-h-0 flex-col gap-4">
        <div className="flex flex-col gap-1 text-sm">
          <span className="font-medium">{t("walkIn.patient")}</span>
          <span className="rounded-md border bg-muted/50 px-3 py-2">{patient.name}</span>
        </div>

        <fieldset className="flex min-h-0 min-w-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          <legend className="mb-1 text-sm font-medium">{t("walkIn.doctors")}</legend>
          {doctors.length === 0 ? <p className="text-sm text-muted-foreground">{t("walkIn.none")}</p> : null}
          {doctors.map((item) => (
            <label
              key={item.id}
              className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 has-checked:border-primary has-checked:bg-primary/5 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
            >
              <input
                type="radio"
                name="doctor"
                value={item.id}
                checked={item.id === doctorId}
                onChange={() => setDoctorId(item.id)}
                className="accent-primary"
              />
              <Avatar className="size-9">
                <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">{initials(item.name)}</AvatarFallback>
              </Avatar>
              <span className="flex min-w-0 flex-col">
                <span className="font-medium">{item.name}</span>
                <span className="text-xs text-muted-foreground">{[item.specialtyName, item.location].filter(Boolean).join(" · ")}</span>
              </span>
            </label>
          ))}
        </fieldset>
      </div>

      {/* Right: the visit details. (What is filled from the doctor is `DoctorDetails`, kept but not shown.) */}
      <div className="flex min-h-0 flex-col gap-4 lg:overflow-y-auto lg:pr-1">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t("walkIn.status")}
            <NativeSelect value={status} onChange={(event) => setStatus(event.target.value as WalkInStatus)} className="w-full font-normal">
              {WALK_IN_STATUSES.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {humanizeCode(value)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            {t("walkIn.type")}
            <NativeSelect value={visitType} onChange={(event) => setVisitType(event.target.value as VisitType)} className="w-full font-normal">
              {VISIT_TYPES.map((value) => (
                <NativeSelectOption key={value} value={value}>
                  {humanizeCode(value)}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </label>
        </div>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("walkIn.reason")}
          <Textarea
            value={reason}
            maxLength={300}
            placeholder={t("walkIn.reasonPlaceholder")}
            onChange={(event) => setReason(event.target.value)}
            className="font-normal"
          />
        </label>

        <ReferralSection
          enabled={referred}
          onEnabledChange={setReferred}
          draft={draft}
          onDraftChange={setDraft}
          nameMissing={nameMissing}
          uploads={uploads}
          disabled={isPending || saving}
        />

        <FormServerError error={error} />
        <Button type="submit" size="lg" disabled={!doctor || isPending || saving}>
          {saving ? t("walkIn.referral.saving") : isPending ? t("walkIn.booking") : t("walkIn.button")}
        </Button>
      </div>
    </form>
  );
}
