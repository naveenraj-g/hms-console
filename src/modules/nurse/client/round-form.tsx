"use client";

import type { ReactNode } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useWatch } from "react-hook-form";
import { buttonVariants } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { FormActions, FormDateTime, FormInput, FormSelect, FormServerError, FormTextarea, useActionForm } from "@/modules/shared/client/forms";
import { choiceLabel } from "@/modules/shared/client/vitals/choice-label";
import { clinicClock } from "@/modules/shared/entities/datetime";
import { nursePaths } from "../entities/paths";
import { CONSCIOUSNESS_CHOICE, ROUND_CHOICES, ROUND_FIELDS, SaveRoundSchema, chartDayOf, emptyRound, roundTotal, type Round, type RoundChoiceName, type RoundFieldName, type RoundValues } from "../entities/stay-chart";
import type { saveRoundAction } from "../server/actions/stay-chart";
import { PainScale } from "./pain-scale";

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-xl border bg-card p-4">
      <legend className="px-1 text-sm font-medium">{title}</legend>
      {description ? <p className="-mt-2 text-xs text-muted-foreground">{description}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </fieldset>
  );
}

/** The clinic calendar day (YYYY-MM-DD) of a time. */
const clinicDay = (instant: string): string => clinicClock.custom(instant, "yyyy-MM-dd");

const unitOf = (name: RoundFieldName) => ROUND_FIELDS.find((field) => field.name === name)!.unit;

/**
 * One round of the chart: add one (`round` is null) or change one. Everything is optional. `mode` "shift" shows only the shift
 * report (the nurses' report chart), the full form everything else; a round that already holds a shift report shows it either way.
 */
export function RoundForm({
  stayId,
  patient,
  round,
  mode,
  day,
  tab,
  openedAt,
  action,
}: {
  stayId: string;
  patient: { name: string; identifier?: string };
  round: Round | null;
  mode: "full" | "shift";
  day: string;
  tab: string;
  /** The clinic time the page was opened at (an ISO time with its offset): a new round starts with it. */
  openedAt: string;
  action: typeof saveRoundAction;
}) {
  const t = useTranslations("nurse.stay");
  const tf = useTranslations("stayChart.fields");
  const tc = useTranslations("stayChart");
  const tv = useTranslations("vitals");
  const router = useRouter();
  const clock = useDateTime();
  // Back to the chart day and tab the nurse came from (a round moved to another day returns to that day).
  const backHref = nursePaths.stay(stayId, { day, tab });

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, SaveRoundSchema, {
    defaultValues: { stayId, roundId: round?.id ?? "", day: round ? chartDayOf(round.recordedAt) : "", takenAt: round?.recordedAt ?? openedAt, ...(round?.values ?? emptyRound()) },
    onSuccess: () => {
      toast.add({ type: "success", title: t("saved") });
      router.push(backHref);
    },
  });
  const { control } = form;
  // A new round is for today, a changed one stays on its own day; any time of that day can be chosen (a forgotten entry is written later).
  const takenDay = clinicDay(round?.recordedAt ?? openedAt);
  const values = useWatch({ control }) as Partial<RoundValues>;
  const shiftOnly = mode === "shift";
  const showShift = shiftOnly || Boolean(round?.values.shiftReport);
  const draft = { ...emptyRound(), ...values } as RoundValues;
  const intake = roundTotal(draft, "intake");
  const output = roundTotal(draft, "output");

  const number = (name: RoundFieldName) => {
    const unit = unitOf(name);
    return <FormInput control={control} name={name} type="text" label={unit ? `${tf(name)} (${unit})` : tf(name)} {...{ inputMode: "decimal" as const }} />;
  };
  const choice = (name: RoundChoiceName) => (
    <FormSelect control={control} name={name} label={tf(name)}>
      <NativeSelectOption value="">{t("notRecorded")}</NativeSelectOption>
      {ROUND_CHOICES.find((item) => item.name === name)!.options.map((option) => (
        <NativeSelectOption key={option.value} value={option.value}>
          {choiceLabel(tv, option.value)}
        </NativeSelectOption>
      ))}
    </FormSelect>
  );
  const total = (label: string, value: number | null) => (
    <div className="flex flex-col gap-1.5 text-sm" aria-live="polite">
      <span className="font-medium">{label}</span>
      <span className="flex h-8 items-center rounded-lg border border-dashed px-2.5 tabular-nums text-muted-foreground">{value === null ? "-" : `${value} ml`}</span>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <Link href={backHref} className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "-ms-2 w-fit")}>
        <ArrowLeftIcon aria-hidden="true" />
        {t("backToChart")}
      </Link>
      <header className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">{t(round ? "form.editTitle" : shiftOnly ? "form.shiftTitle" : "form.addTitle")}</h1>
        <p className="text-sm text-muted-foreground">{[patient.name, patient.identifier, round ? t("form.editDescription", { time: clock.dateTime(round.recordedAt) }) : t("form.addDescription")].filter(Boolean).join(" · ")}</p>
      </header>

      <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-4" aria-busy={isPending}>
        <FormServerError error={serverError} />
        <input type="hidden" {...form.register("stayId")} />
        <input type="hidden" {...form.register("roundId")} />
        <input type="hidden" {...form.register("day")} />

        <Section title={t("groups.time")}>
          <FormDateTime control={control} name="takenAt" label={t("takenAt")} description={t("takenAtHint")} minDate={takenDay} maxDate={takenDay} />
        </Section>

        {shiftOnly ? null : (
          <>
            <Section title={t("groups.vitals")}>
              {number("temperature")}
              {number("pulse")}
              {number("respiratoryRate")}
              {number("systolic")}
              {number("diastolic")}
              {number("spo2")}
              {number("oxygenFlow")}
              {choice("oxygenSupport")}
              {number("weight")}
            </Section>

            <Section title={t("groups.consciousness")}>
              {choice(CONSCIOUSNESS_CHOICE.name)}
              {number("gcs")}
              <PainScale control={control} name="painScore" label={`${tf("painScore")} (${unitOf("painScore")})`} />
            </Section>

            <Section title={t("groups.intake")} description={t("groups.intakeHint")}>
              {number("intakeOral")}
              {number("intakeIv")}
              {total(tc("totalIntake"), intake)}
              {number("outputUrine")}
              {number("outputDrain")}
              {number("outputOther")}
              {total(tc("totalOutput"), output)}
            </Section>

            <Section title={t("groups.notes")}>
              <FormTextarea control={control} name="complaints" label={tf("complaints")} rows={3} className="sm:col-span-2 lg:col-span-3" />
              <FormTextarea control={control} name="remarks" label={tf("remarks")} rows={3} className="sm:col-span-2 lg:col-span-3" />
            </Section>
          </>
        )}

        {showShift ? (
          <Section title={t("groups.shiftReport")} description={t("groups.shiftReportHint")}>
            <FormTextarea control={control} name="shiftReport" label={tf("shiftReport")} rows={6} className="sm:col-span-2 lg:col-span-3" />
          </Section>
        ) : null}

        <FormActions isPending={isPending} submit={t("save")} submitting={t("saving")} cancel={t("cancel")} cancelHref={backHref} />
      </form>
    </div>
  );
}
