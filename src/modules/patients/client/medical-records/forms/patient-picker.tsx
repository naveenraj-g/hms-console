"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { useRouter } from "@/i18n/navigation";
import { ReferenceField } from "@/modules/shared/client/fhir";
import { emptyReference, type Reference } from "@/modules/shared/entities/fhir";
import { medicalRecordPaths } from "../../../entities/paths";

/** Asks which patient the records are for, then opens the upload page for that patient. */
export function PatientPicker() {
  const t = useTranslations("patients.medicalRecords.upload.patient");
  const router = useRouter();
  const form = useForm<{ patient: Reference }>({ defaultValues: { patient: emptyReference() } });
  const chosen = useWatch({ control: form.control, name: "patient" });

  // Choosing a patient is the whole step: go on as soon as there is one.
  const reference = chosen?.reference ?? "";
  useEffect(() => {
    if (reference.startsWith("Patient/")) router.replace(medicalRecordPaths.upload(reference));
  }, [reference, router]);

  return <ReferenceField control={form.control} name="patient" label={t("label")} description={t("help")} endpoint="/api/patients/patients/search" />;
}
