"use client";

import type { ReactNode } from "react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useErrorText } from "./use-error-text";

interface BaseProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  label: ReactNode;
  description?: ReactNode;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Label + control + description + error, wired to React Hook Form. The error message is translated
 * (validation keys become text in the user's language), shown in an `alert`, and the control gets
 * `aria-invalid` and `aria-describedby` so assistive technology reads it with the field.
 */
function FormField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  className,
  children,
}: Pick<BaseProps<T>, "control" | "name" | "label" | "description" | "className"> & {
  children: (props: { id: string; invalid: boolean; describedBy?: string; field: Record<string, unknown> }) => ReactNode;
}) {
  const text = useErrorText();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const id = `field-${name.replace(/\./g, "-")}`;
        const message = text.field(fieldState.error?.message);
        const describedBy = [description ? `${id}-description` : undefined, message ? `${id}-error` : undefined]
          .filter(Boolean)
          .join(" ");

        return (
          <Field data-invalid={fieldState.invalid || undefined} className={className}>
            <FieldLabel htmlFor={id}>{label}</FieldLabel>
            {children({ id, invalid: fieldState.invalid, describedBy: describedBy || undefined, field })}
            {description ? <FieldDescription id={`${id}-description`}>{description}</FieldDescription> : null}
            {message ? <FieldError id={`${id}-error`} errors={[{ message }]} /> : null}
          </Field>
        );
      }}
    />
  );
}

export function FormInput<T extends FieldValues>({
  type = "text",
  placeholder,
  disabled,
  ...rest
}: BaseProps<T> & { type?: React.HTMLInputTypeAttribute }) {
  return (
    <FormField {...rest}>
      {({ id, invalid, describedBy, field }) => (
        <Input
          {...(field as object)}
          id={id}
          type={type}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          // Controlled inputs must never receive undefined.
          value={(field.value as string | undefined) ?? ""}
        />
      )}
    </FormField>
  );
}

export function FormTextarea<T extends FieldValues>({ placeholder, disabled, ...rest }: BaseProps<T>) {
  return (
    <FormField {...rest}>
      {({ id, invalid, describedBy, field }) => (
        <Textarea
          {...(field as object)}
          id={id}
          placeholder={placeholder}
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          value={(field.value as string | undefined) ?? ""}
        />
      )}
    </FormField>
  );
}

/** A native `<select>`: put `<NativeSelectOption>` children inside. Works with the keyboard and on phones without extra code. */
export function FormSelect<T extends FieldValues>({
  disabled,
  children,
  ...rest
}: BaseProps<T> & { children: ReactNode }) {
  return (
    <FormField {...rest}>
      {({ id, invalid, describedBy, field }) => (
        <NativeSelect
          {...(field as object)}
          id={id}
          disabled={disabled}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          value={(field.value as string | undefined) ?? ""}
        >
          {children}
        </NativeSelect>
      )}
    </FormField>
  );
}
