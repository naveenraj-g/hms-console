"use client";

import type { ReactNode } from "react";
import { ArrowLeftIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { buttonVariants } from "@/components/ui/button";
import { NativeSelectOption } from "@/components/ui/native-select";
import { toast } from "@/components/ui/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { FormActions, FormDateTime, FormInput, FormSelect, FormServerError, FormTextarea, useActionForm } from "@/modules/shared/client/forms";
import { lifestyleChoiceLabel } from "@/modules/shared/client/lifestyle/choice-label";
import { nursePaths } from "../entities/paths";
import { LIFESTYLE_CHOICES, LIFESTYLE_COMMENT, LIFESTYLE_NUMBERS, SaveLifestyleSchema, emptyLifestyle, type LifestyleChoiceName, type LifestyleEntry, type LifestyleNumberName, type LifestyleValues } from "../entities/lifestyle";
import type { saveLifestyleAction } from "../server/actions/lifestyle";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-4 rounded-xl border bg-card p-4">
      <legend className="px-1 text-sm font-medium">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>
    </fieldset>
  );
}

/**
 * Adding a lifestyle entry (`entry` is null) or changing one: one page for both. A new entry starts from the patient's
 * last one (`previous`, from any visit), which the nurse confirms or changes. Saving goes back to the visit's Lifestyle tab.
 */
export function LifestyleForm({
  appointmentId,
  patient,
  entry,
  previous,
  action,
}: {
  appointmentId: string;
  patient: { name: string; identifier?: string };
  entry: LifestyleEntry | null;
  previous: LifestyleValues | null;
  action: typeof saveLifestyleAction;
}) {
  const t = useTranslations("nurse.lifestyle");
  const tl = useTranslations("lifestyle");
  const router = useRouter();
  const clock = useDateTime();
  const backHref = nursePaths.lifestyleTab(appointmentId);
  const prefilled = !entry && previous !== null;

  const { form, handleSubmitWithAction, serverError, isPending } = useActionForm(action, SaveLifestyleSchema, {
    // The comment is about one visit, so it is never carried over.
    defaultValues: { appointmentId, entryId: entry?.id ?? "", takenAt: entry?.recordedAt ?? "", ...(entry?.values ?? { ...(previous ?? emptyLifestyle()), comment: "" }) },
    onSuccess: () => {
      toast.add({ type: "success", title: t("saved") });
      router.push(backHref);
    },
  });
  const { control } = form;

  const number = (name: LifestyleNumberName) => {
    const unit = LIFESTYLE_NUMBERS.find((item) => item.name === name)!.unit;
    return <FormInput control={control} name={name} type="text" label={`${tl(`fields.${name}`)} (${unit})`} {...{ inputMode: "decimal" as const }} />;
  };
  const choice = (name: LifestyleChoiceName) => (
    <FormSelect control={control} name={name} label={tl(`fields.${name}`)}>
      <NativeSelectOption value="">{t("notAsked")}</NativeSelectOption>
      {LIFESTYLE_CHOICES.find((item) => item.name === name)!.options.map((option) => (
        <NativeSelectOption key={option.value} value={option.value}>
          {lifestyleChoiceLabel(tl, option.value)}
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
        <h1 className="text-xl font-semibold">{t(entry ? "form.editTitle" : "form.addTitle")}</h1>
        <p className="text-sm text-muted-foreground">
          {[patient.name, patient.identifier, entry ? t("form.editDescription", { time: clock.dateTime(entry.recordedAt) }) : t("form.addDescription")].filter(Boolean).join(" · ")}
        </p>
        {prefilled ? <p className="text-sm text-muted-foreground">{t("prefilled")}</p> : null}
      </header>

      <form onSubmit={handleSubmitWithAction} noValidate className="flex flex-col gap-4" aria-busy={isPending}>
        <FormServerError error={serverError} />
        <input type="hidden" {...form.register("appointmentId")} />
        <input type="hidden" {...form.register("entryId")} />

        <Section title={t("groups.smoking")}>
          {choice("smoking")}
          {number("smokingPacks")}
          {number("smokingYears")}
          {choice("tobaccoChewing")}
        </Section>

        <Section title={t("groups.drinkAndEat")}>
          {choice("alcohol")}
          {number("alcoholUnits")}
          {choice("diet")}
          {number("waterIntake")}
          {number("caffeineCups")}
        </Section>

        <Section title={t("groups.activityAndSleep")}>
          {choice("activity")}
          {number("activityMinutes")}
          {number("sleepHours")}
          {choice("stress")}
        </Section>

        <Section title={t("groups.entry")}>
          <FormDateTime control={control} name="takenAt" label={t("takenAt")} description={t("takenAtHint")} />
          <FormTextarea control={control} name={LIFESTYLE_COMMENT.name} label={tl("fields.comment")} rows={3} className="sm:col-span-2" />
        </Section>

        <FormActions isPending={isPending} submit={t("save")} submitting={t("saving")} cancel={t("cancel")} cancelHref={backHref} />
      </form>
    </div>
  );
}
