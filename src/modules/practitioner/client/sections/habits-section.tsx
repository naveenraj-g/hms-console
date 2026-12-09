"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { HABITS, type HabitValues } from "../../entities/chart";
import type { Observation } from "../../entities/fhir";
import { EntryList } from "../entry-list";
import { useChartFormat } from "../use-chart-format";

/** Alcohol and smoking (social history Observations). */
export function HabitsSection({
  observations,
  readOnly,
  onRecord,
  onMistake,
}: {
  observations: Observation[];
  readOnly: boolean;
  onRecord: (values: HabitValues) => void;
  onMistake: (id: string) => void;
}) {
  const t = useTranslations("practitioner.chart");
  const format = useChartFormat();
  const [values, setValues] = useState<HabitValues>({});

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onRecord(values);
    setValues({});
  };

  return (
    <div className="flex flex-col gap-4">
      {!readOnly ? (
        <form onSubmit={submit} className="flex flex-col gap-3">
          {HABITS.map((habit) => {
            const chosen = values[habit.key];
            return (
              <fieldset key={habit.key} className="flex flex-col gap-1.5">
                <legend className="mb-1 font-medium">{t(`habits.${habit.key}`)}</legend>
                <div className="flex flex-wrap gap-1">
                  {habit.answers.map((answer) => (
                    <Button
                      key={answer}
                      type="button"
                      size="sm"
                      variant={chosen?.answer === answer ? "default" : "outline"}
                      aria-pressed={chosen?.answer === answer}
                      onClick={() => setValues({ ...values, [habit.key]: chosen?.answer === answer ? undefined : { answer, note: chosen?.note ?? "" } })}
                    >
                      {t(`habits.answers.${answer}`)}
                    </Button>
                  ))}
                </div>
                {chosen ? (
                  <Input
                    value={chosen.note}
                    maxLength={200}
                    placeholder={t("habits.note")}
                    aria-label={`${t("habits.note")}: ${t(`habits.${habit.key}`)}`}
                    onChange={(event) => setValues({ ...values, [habit.key]: { ...chosen, note: event.target.value } })}
                  />
                ) : null}
              </fieldset>
            );
          })}
          <Button type="submit" disabled={!Object.values(values).some(Boolean)} className="self-end">
            {t("habits.record")}
          </Button>
        </form>
      ) : null}
      <EntryList
        empty={t("habits.empty")}
        action={readOnly ? undefined : { label: t("mistake"), run: onMistake }}
        entries={[...observations].reverse().map((item) => ({
          id: item.id,
          title: format.observation(item),
          detail: [item.note?.[0]?.text, format.dateTime(item.effectiveDateTime)].filter(Boolean).join(" · "),
          off: item.status === "entered-in-error",
        }))}
      />
    </div>
  );
}
