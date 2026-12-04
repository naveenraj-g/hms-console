"use client";

import { useTranslations } from "next-intl";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { useErrorText } from "@/modules/shared/client/forms";

/** FHIR `daysOfWeek` codes, in the order a week is shown. A closed list in FHIR R4, so fixed here. */
const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

/** The seven weekdays as toggle buttons (pressed = open that day). The value is a list of FHIR day codes. */
export function DaysOfWeekField<T extends FieldValues>({ control, name, label }: { control: Control<T>; name: FieldPath<T>; label: string }) {
  const t = useTranslations("fhirForm.days");
  const text = useErrorText();
  const id = `field-${name.replace(/\./g, "-")}`;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const selected = (field.value ?? []) as string[];
        const message = text.field(fieldState.error?.message);
        return (
          <Field data-invalid={fieldState.invalid || undefined}>
            <FieldLabel id={id}>{label}</FieldLabel>
            <div role="group" aria-labelledby={id} className="flex flex-wrap gap-1">
              {DAYS.map((day) => {
                const pressed = selected.includes(day);
                return (
                  <Button
                    key={day}
                    type="button"
                    size="sm"
                    variant={pressed ? "default" : "outline"}
                    aria-pressed={pressed}
                    onClick={() => field.onChange(pressed ? selected.filter((d) => d !== day) : [...selected, day])}
                  >
                    {t(day)}
                  </Button>
                );
              })}
            </div>
            {message ? <FieldError errors={[{ message }]} /> : null}
          </Field>
        );
      }}
    />
  );
}
