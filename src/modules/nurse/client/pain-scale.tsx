"use client";

import { useTranslations } from "next-intl";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Field, FieldLabel } from "@/components/ui/field";
import { cn } from "@/lib/utils";

const SCORES = Array.from({ length: 11 }, (_, score) => String(score));

/** The comparative pain scale of the paper chart: tap a number from 0 (pain free) to 10 (unspeakable); tap it again to clear. */
export function PainScale<T extends FieldValues>({ control, name, label }: { control: Control<T>; name: FieldPath<T>; label: string }) {
  const t = useTranslations("nurse.stay.pain");
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field className="sm:col-span-2 lg:col-span-3">
          <FieldLabel id={`${name}-label`}>{label}</FieldLabel>
          <div role="radiogroup" aria-labelledby={`${name}-label`} className="grid grid-cols-6 gap-2 sm:grid-cols-11">
            {SCORES.map((score) => {
              const selected = field.value === score;
              return (
                <button
                  key={score}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => field.onChange(selected ? "" : score)}
                  className={cn(
                    "flex flex-col items-center gap-0.5 rounded-lg border px-1 py-2 text-center outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                    selected ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
                  )}
                >
                  <span className="text-base font-semibold tabular-nums">{score}</span>
                  <span className="text-[10px] leading-tight">{t(score as "0")}</span>
                </button>
              );
            })}
          </div>
        </Field>
      )}
    />
  );
}
