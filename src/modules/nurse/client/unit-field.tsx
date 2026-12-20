"use client";

import { useState } from "react";
import { useController, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useErrorText } from "@/modules/shared/client/forms";

/** One way of entering a measurement. The form's value is always in the unit the record keeps; a unit only changes what the nurse types. */
export interface UnitChoice {
  id: string;
  label: string;
  /** One text box per entry, each with a short caption (feet and inches are two boxes). */
  boxes: { caption?: string; placeholder?: string }[];
  /** The typed numbers (an empty box counts as 0) in the record's unit, as text. */
  toRecord: (typed: number[]) => string;
  /** What to show for a value in the record's unit. */
  fromRecord: (value: number) => string[];
}

const parts = (choice: UnitChoice, recorded: string): string[] => {
  if (recorded.trim() === "") return choice.boxes.map(() => "");
  const value = Number(recorded);
  return Number.isFinite(value) ? choice.fromRecord(value) : [recorded, ...choice.boxes.slice(1).map(() => "")];
};

/**
 * A measurement with a unit switch (weight in kg or lb, height in cm or ft and in, temperature in °F or °C). The form holds the
 * value in the record's unit; switching the unit re-writes the boxes from it, so nothing is lost and nothing is typed twice.
 */
export function UnitField<T extends FieldValues>({ control, name, label, unitLabel, units }: { control: Control<T>; name: FieldPath<T>; label: string; unitLabel: string; units: UnitChoice[] }) {
  const text = useErrorText();
  const { field, fieldState } = useController({ control, name });
  const [unitId, setUnitId] = useState(units[0].id);
  const unit = units.find((item) => item.id === unitId) ?? units[0];
  const recorded = String(field.value ?? "");
  const [typed, setTyped] = useState(() => parts(unit, recorded));
  const id = `field-${name}`;
  const message = text.field(fieldState.error?.message);

  function type(index: number, value: string) {
    const next = typed.map((box, position) => (position === index ? value : box));
    setTyped(next);
    if (next.every((box) => box.trim() === "")) return field.onChange("");
    const numbers = next.map((box) => (box.trim() === "" ? 0 : Number(box)));
    // Text that is not a number goes on as it is, so the schema reports it on this field.
    field.onChange(numbers.every(Number.isFinite) ? unit.toRecord(numbers) : "x");
  }

  function switchUnit(next: string) {
    const choice = units.find((item) => item.id === next) ?? units[0];
    setUnitId(choice.id);
    setTyped(parts(choice, recorded));
  }

  return (
    <Field data-invalid={fieldState.invalid || undefined}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="flex items-center gap-2">
        {unit.boxes.map((box, index) => (
          <div key={index} className="flex min-w-0 flex-1 items-center gap-1.5">
            <Input
              ref={index === 0 ? field.ref : undefined}
              id={index === 0 ? id : `${id}-${index}`}
              type="text"
              inputMode="decimal"
              value={typed[index] ?? ""}
              placeholder={box.placeholder}
              aria-invalid={fieldState.invalid}
              aria-describedby={message ? `${id}-error` : undefined}
              aria-label={box.caption && index > 0 ? `${label} (${box.caption})` : undefined}
              onBlur={field.onBlur}
              onChange={(event) => type(index, event.target.value)}
            />
            {box.caption ? <span className="text-sm text-muted-foreground">{box.caption}</span> : null}
          </div>
        ))}
        {units.length > 1 ? (
          <NativeSelect aria-label={`${label}: ${unitLabel}`} value={unitId} onChange={(event) => switchUnit(event.target.value)} className="w-24 shrink-0">
            {units.map((item) => (
              <NativeSelectOption key={item.id} value={item.id}>
                {item.label}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        ) : null}
      </div>
      {message ? <FieldError id={`${id}-error`} errors={[{ message }]} /> : null}
    </Field>
  );
}
