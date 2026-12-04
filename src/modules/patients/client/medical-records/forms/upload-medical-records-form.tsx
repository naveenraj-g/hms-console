"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAction } from "next-safe-action/hooks";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { FileDropzone, FileUploadProvider, useFileUploads } from "@/modules/shared/client/filenest";
import { FormConcept, FormDateTime, FormServerError, FormTextarea, useErrorText } from "@/modules/shared/client/forms";
import type { ActionError } from "@/modules/shared/entities";
import { configureZodMessages } from "@/modules/shared/entities/validation/zod-config";
import {
  MEDICAL_RECORD_RULES,
  MedicalRecordDetailsSchema,
  emptyMedicalRecordDetails,
  type MedicalRecordResult,
  type TMedicalRecordDetails,
} from "../../../entities/medical-record";
import type { uploadMedicalRecordsAction } from "../../../server/actions/medical-records";

configureZodMessages();

export interface MedicalRecordPatient {
  id: string;
  name: string;
}

/**
 * Upload past medical records for one patient. The files go straight from the browser to file storage with a
 * token the server makes for this patient only; then the server checks the files and saves one record per file.
 * `doneHref`, when given, is where to go once everything is saved (otherwise the page just refreshes).
 */
export function UploadMedicalRecords({
  patient,
  fileConfig,
  uploadAction,
  doneHref,
}: {
  patient: MedicalRecordPatient;
  fileConfig: { projectId: string; baseUrl: string };
  uploadAction: typeof uploadMedicalRecordsAction;
  doneHref?: string;
}) {
  return (
    // Keyed by patient: a different patient gets a fresh token and a fresh list, never the previous one's.
    <FileUploadProvider key={patient.id} projectId={fileConfig.projectId} baseUrl={fileConfig.baseUrl} tokenUrl={`/api/patients/patients/${patient.id}/medical-records/upload-token`}>
      <UploadForm patient={patient} uploadAction={uploadAction} doneHref={doneHref} />
    </FileUploadProvider>
  );
}

function UploadForm({ patient, uploadAction, doneHref }: { patient: MedicalRecordPatient; uploadAction: typeof uploadMedicalRecordsAction; doneHref?: string }) {
  const t = useTranslations("patients.medicalRecords.upload");
  const text = useErrorText();
  const router = useRouter();
  const uploads = useFileUploads(MEDICAL_RECORD_RULES);
  const [defaults] = useState(emptyMedicalRecordDetails);
  const [serverError, setServerError] = useState<ActionError | null>(null);
  const [notSaved, setNotSaved] = useState<MedicalRecordResult[]>([]);
  const [noFiles, setNoFiles] = useState(false);

  const form = useForm<TMedicalRecordDetails>({ resolver: zodResolver(MedicalRecordDetailsSchema) as never, defaultValues: defaults });

  const { execute, isPending } = useAction(uploadAction, {
    onSuccess: ({ data }) => {
      const results = (data ?? []) as MedicalRecordResult[];
      const saved = results.filter((result) => !result.error);
      const failed = results.filter((result) => result.error);
      // Saved files are done; the ones that failed stay in the list, already uploaded, so "save" tries only those again.
      uploads.discard(saved.map((result) => result.fileId));
      setNotSaved(failed);
      if (failed.length === 0) {
        toast.add({ type: "success", title: t("saved"), description: t("savedDetail", { count: saved.length }) });
        form.reset(emptyMedicalRecordDetails());
        uploads.clear();
        if (doneHref) router.push(doneHref);
      } else {
        toast.add({ type: "warning", title: t("partial"), description: t("partialDetail", { saved: saved.length, failed: failed.length }) });
      }
      router.refresh();
    },
    onError: ({ error }) => {
      setServerError((error.serverError as ActionError | undefined) ?? { code: "NETWORK" });
    },
  });

  const busy = uploads.isUploading || isPending;

  const onSubmit = form.handleSubmit(async (values) => {
    setServerError(null);
    setNotSaved([]);
    if (uploads.items.length === 0) {
      setNoFiles(true);
      return;
    }
    setNoFiles(false);
    const stored = await uploads.uploadAll();
    // Files that did not upload show their own problem in the list; the ones that did are saved now.
    if (stored.length > 0) execute({ ...values, patientId: patient.id, fileIds: stored.map((file) => file.id) });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-6" aria-busy={busy}>
      <FormServerError error={serverError} />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">{t("files")}</h2>
        <FileDropzone uploads={uploads} disabled={isPending} />
        {noFiles ? (
          <p role="alert" className="text-sm text-destructive">
            {t("noFiles")}
          </p>
        ) : null}
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-semibold">{t("details")}</h2>
        <p className="text-sm text-muted-foreground">{t("detailsHelp")}</p>
        <FormConcept control={form.control} name="type" label={t("type")} description={t("typeHelp")} resource="DocumentReference" field="type" />
        <div className="grid gap-4 sm:grid-cols-2">
          <FormDateTime control={form.control} name="recordDate" mode="date" label={t("recordDate")} description={t("recordDateHelp")} />
        </div>
        <FormTextarea control={form.control} name="description" label={t("description")} description={t("descriptionHelp")} />
      </section>

      {notSaved.length > 0 ? (
        <div role="alert" className="space-y-1 rounded-lg border border-destructive/40 p-3 text-sm">
          <p className="font-medium text-destructive">{t("notSaved")}</p>
          <ul className="list-disc ps-5">
            {notSaved.map((result) => (
              <li key={result.fileId}>
                {result.filename}: {text.code({ code: result.error?.code ?? "INTERNAL", detail: result.error?.detail } as ActionError)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={busy || uploads.items.length === 0}>
          {uploads.isUploading ? t("uploading") : isPending ? t("saving") : t("submit", { count: uploads.items.length })}
        </Button>
        {doneHref ? (
          <Link href={doneHref} className="text-sm underline-offset-4 hover:underline">
            {t("cancel")}
          </Link>
        ) : null}
      </div>
    </form>
  );
}
