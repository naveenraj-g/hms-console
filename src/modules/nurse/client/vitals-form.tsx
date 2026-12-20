"use client";

import { useMemo, type ReactNode } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useWatch } from "react-hook-form";
import { NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import { useRouter } from "@/i18n/navigation";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { FormActions, FormDateTime, FormInput, FormSelect, FormServerError, FormTextarea, useActionForm } from "@/modules/shared/client/forms";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { cmToFeetInches, celsiusToFahrenheit, fahrenheitToCelsius, feetInchesToCm, kilosToPounds, poundsToKilos, roundTo } from "../entities/units";
import { SaveVitalsSchema, VITAL_CHOICES, VITAL_COMMENT, VITAL_FIELDS, bodyMassIndex, emptyVitals, type ChoiceName, type VitalName, type VitalsReading } from "../entities/vitals";
import { nursePaths } from "../entities/paths";
import type { saveVitalsAction } from "../server/actions/vitals";
import { choiceLabel } from "@/modules/shared/client/vitals/choice-label";
import { UnitField, type UnitChoice } from "./unit-field";

const unitOf = (name: VitalName) => VITAL_FIELDS.find((item) => item.name === name)!.unit;

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-xl border bg-card p-4">
      <legend className="px-1 text-sm font-medium">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </fieldset>
  );
}

/**
 * Adding a reading (`reading` is null) or changing one: one page for both, so the form has room for every measurement.
 * Saving goes back to the visit, whose list is read again from the server.
 */
export function VitalsForm({ appointmentId, patient, reading, action }: { appointmentId: string; patient: { name: string; identifier?: string }; reading: VitalsReading | null; action: typeof saveVitalsAction }) {
  const t = useTranslations("nurse.vitals");
  const tv = useTranslations("vitals");
  const router = useRouter();
  const clock = useDateTime();
  const backHref = nursePaths.visit(appointmentId);

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, SaveVitalsSchema, {
    defaultValues: { appointmentId, readingId: reading?.id ?? "", takenAt: reading?.recordedAt ?? "", ...(reading?.values ?? emptyVitals()) },
    onSuccess: () => {
      toast.add({ type: "success", title: t("saved") });
      router.push(backHref);
    },
  });
  const { control } = form;
  const [weight, height] = useWatch({ control, name: ["weight", "height"] });
  const bmi = bodyMassIndex(weight ?? "", height ?? "");

  const units = useMemo(
    () => ({
      weight: [
        { id: "kg", label: "kg", boxes: [{}], toRecord: ([kilos]) => roundTo(kilos, 2), fromRecord: (kilos) => [roundTo(kilos, 2)] },
        { id: "lb", label: "lb", boxes: [{}], toRecord: ([pounds]) => roundTo(poundsToKilos(pounds), 2), fromRecord: (kilos) => [roundTo(kilosToPounds(kilos), 1)] },
      ] satisfies UnitChoice[],
      height: [
        { id: "cm", label: "cm", boxes: [{}], toRecord: ([cm]) => roundTo(cm, 1), fromRecord: (cm) => [roundTo(cm, 1)] },
        {
          id: "ft",
          label: "ft in",
          boxes: [{ caption: "ft" }, { caption: "in" }],
          toRecord: ([feet, inches]) => roundTo(feetInchesToCm(feet, inches), 1),
          fromRecord: (cm) => {
            const { feet, inches } = cmToFeetInches(cm);
            return [String(feet), String(inches)];
          },
        },
      ] satisfies UnitChoice[],
      temperature: [
        { id: "f", label: "°F", boxes: [{}], toRecord: ([degrees]) => roundTo(degrees, 1), fromRecord: (degrees) => [roundTo(degrees, 1)] },
        { id: "c", label: "°C", boxes: [{}], toRecord: ([degrees]) => roundTo(celsiusToFahrenheit(degrees), 1), fromRecord: (degrees) => [roundTo(fahrenheitToCelsius(degrees), 1)] },
      ] satisfies UnitChoice[],
    }),
    [],
  );

  const number = (name: VitalName) => {
    const unit = unitOf(name);
    return <FormInput control={control} name={name} type="text" label={unit ? `${tv(`fields.${name}`)} (${unit})` : tv(`fields.${name}`)} {...{ inputMode: "decimal" as const }} />;
  };
  const choice = (name: ChoiceName) => (
    <FormSelect control={control} name={name} label={tv(`fields.${name}`)}>
      <NativeSelectOption value="">{t("notMeasured")}</NativeSelectOption>
      {VITAL_CHOICES.find((item) => item.name === name)!.options.map((option) => (
        <NativeSelectOption key={option.value} value={option.value}>
          {choiceLabel(tv, option.value)}
        </NativeSelectOption>
      ))}
    </FormSelect>
  );

  return (
    <div className="flex flex-col gap-4">
      <Link href={backHref} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ms-2 w-fit")}>
        <ArrowLeftIcon aria-hidden="true" />
        {t("backToVisit")}
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">{t(reading ? "form.editTitle" : "form.addTitle")}</h1>
        <p className="text-sm text-muted-foreground">
          {[patient.name, patient.identifier, reading ? t("form.editDescription", { time: clock.dateTime(reading.recordedAt) }) : t("form.addDescription")].filter(Boolean).join(" · ")}
        </p>
      </header>

      <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-4" aria-busy={isPending}>
        <FormServerError error={serverError} />
        <input type="hidden" {...form.register("appointmentId")} />
        <input type="hidden" {...form.register("readingId")} />

        <Section title={t("groups.body")}>
          <UnitField control={control} name="weight" label={tv("fields.weight")} unitLabel={t("unit")} units={units.weight} />
          <UnitField control={control} name="height" label={tv("fields.height")} unitLabel={t("unit")} units={units.height} />
          <div className="flex flex-col gap-1.5 text-sm" aria-live="polite">
            <span className="font-medium">{tv("bmi")}</span>
            <span className="flex h-8 items-center rounded-lg border border-dashed px-2.5 tabular-nums text-muted-foreground">{bmi ?? "-"}</span>
          </div>
          {number("hipToWaist")}
          {number("neckCircumference")}
        </Section>

        <Section title={t("groups.circulation")}>
          {number("systolic")}
          {number("diastolic")}
          {number("pulse")}
          {number("respiratoryRate")}
          {number("spo2")}
          {choice("oxygenSupport")}
          {choice("capillaryRefill")}
          <UnitField control={control} name="temperature" label={tv("fields.temperature")} unitLabel={t("unit")} units={units.temperature} />
        </Section>

        <Section title={t("groups.sugarAndPain")}>
          {number("bloodSugarFasting")}
          {number("bloodSugarRandom")}
          {number("painScore")}
        </Section>

        <Section title={t("groups.reading")}>
          <FormDateTime control={control} name="takenAt" label={t("takenAt")} description={t("takenAtHint")} />
          <FormTextarea control={control} name={VITAL_COMMENT.name} label={tv("fields.comment")} rows={3} className="sm:col-span-2" />
        </Section>

        <FormActions isPending={isPending} submit={t("save")} submitting={t("saving")} cancel={t("cancel")} cancelHref={backHref} />
      </form>
    </div>
  );
}
