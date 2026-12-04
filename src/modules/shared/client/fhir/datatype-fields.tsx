"use client";

import { useTranslations } from "next-intl";
import type { Control, FieldValues } from "react-hook-form";
import { FormCode, FormConcept, FormInput, FormTextarea } from "@/modules/shared/client/forms";
import { path } from "./paths";

/**
 * Form fields for the FHIR datatypes, shared by every resource. Each takes the form `control`, the form
 * path of the value (`base`, e.g. "identifiers.0"), and the FHIR `resource` and element path (`element`,
 * e.g. "identifier" or "contact.telecom") that tell which value set supplies the codes.
 */
interface Props<T extends FieldValues> {
  control: Control<T>;
  base: string;
  resource: string;
  element: string;
}

const GRID = "grid gap-4 sm:grid-cols-2";

export function PeriodFields<T extends FieldValues>({ control, base }: Pick<Props<T>, "control" | "base">) {
  const t = useTranslations("fhirForm.period");
  return (
    <div className={GRID}>
      <FormInput control={control} name={path<T>(base, "start")} label={t("start")} placeholder="2026-01-31" />
      <FormInput control={control} name={path<T>(base, "end")} label={t("end")} placeholder="2026-12-31" description={t("hint")} />
    </div>
  );
}

export function IdentifierFields<T extends FieldValues>({ control, base, resource, element }: Props<T>) {
  const t = useTranslations("fhirForm.identifier");
  return (
    <div className="space-y-4">
      <div className={GRID}>
        <FormConcept control={control} name={path<T>(base, "type")} label={t("type")} resource={resource} field={`${element}.type`} />
        <FormCode control={control} name={path<T>(base, "use")} label={t("use")} resource={resource} field={`${element}.use`} />
        <FormInput control={control} name={path<T>(base, "value")} label={t("value")} />
        <FormInput control={control} name={path<T>(base, "system")} label={t("system")} description={t("systemHint")} placeholder="urn:oid:…" />
      </div>
      <PeriodFields control={control} base={path<T>(base, "period")} />
    </div>
  );
}

export function ContactPointFields<T extends FieldValues>({ control, base, resource, element }: Props<T>) {
  const t = useTranslations("fhirForm.telecom");
  return (
    <div className="space-y-4">
      <div className={GRID}>
        <FormCode control={control} name={path<T>(base, "system")} label={t("system")} resource={resource} field={`${element}.system`} />
        <FormInput control={control} name={path<T>(base, "value")} label={t("value")} />
        <FormCode control={control} name={path<T>(base, "use")} label={t("use")} resource={resource} field={`${element}.use`} />
        <FormInput control={control} name={path<T>(base, "rank")} label={t("rank")} description={t("rankHint")} />
      </div>
      <PeriodFields control={control} base={path<T>(base, "period")} />
    </div>
  );
}

export function AddressFields<T extends FieldValues>({ control, base, resource, element }: Props<T>) {
  const t = useTranslations("fhirForm.address");
  return (
    <div className="space-y-4">
      <div className={GRID}>
        <FormCode control={control} name={path<T>(base, "use")} label={t("use")} resource={resource} field={`${element}.use`} />
        <FormCode control={control} name={path<T>(base, "type")} label={t("type")} resource={resource} field={`${element}.type`} />
      </div>
      <FormTextarea control={control} name={path<T>(base, "line")} label={t("line")} description={t("lineHint")} />
      <div className={GRID}>
        <FormInput control={control} name={path<T>(base, "city")} label={t("city")} />
        <FormInput control={control} name={path<T>(base, "district")} label={t("district")} />
        <FormInput control={control} name={path<T>(base, "state")} label={t("state")} />
        <FormInput control={control} name={path<T>(base, "postalCode")} label={t("postalCode")} />
        <FormInput control={control} name={path<T>(base, "country")} label={t("country")} />
        <FormInput control={control} name={path<T>(base, "text")} label={t("text")} />
      </div>
      <PeriodFields control={control} base={path<T>(base, "period")} />
    </div>
  );
}

export function HumanNameFields<T extends FieldValues>({ control, base, resource, element }: Props<T>) {
  const t = useTranslations("fhirForm.name");
  return (
    <div className={GRID}>
      <FormCode control={control} name={path<T>(base, "use")} label={t("use")} resource={resource} field={`${element}.use`} />
      <FormInput control={control} name={path<T>(base, "prefix")} label={t("prefix")} />
      <FormInput control={control} name={path<T>(base, "given")} label={t("given")} description={t("givenHint")} />
      <FormInput control={control} name={path<T>(base, "family")} label={t("family")} />
      <FormInput control={control} name={path<T>(base, "suffix")} label={t("suffix")} />
      <FormInput control={control} name={path<T>(base, "text")} label={t("text")} />
    </div>
  );
}
