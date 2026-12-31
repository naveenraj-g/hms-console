"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { XIcon } from "lucide-react";
import { Controller, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { Badge } from "@/components/ui/badge";
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { ConceptPicker } from "@/modules/shared/client/terminology/concept-picker";
import { useFieldConcepts } from "@/modules/shared/client/terminology/use-field-concepts";
import type { CodeableConcept, Coding } from "@/modules/shared/entities/fhir";
import { DateTimePicker } from "./date-time-picker";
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

/** A date or a date and time chosen with a calendar (and a time field), not typed. The value is an ISO string. */
export function FormDateTime<T extends FieldValues>({ mode = "datetime", placeholder, disabled, minDate, maxDate, ...rest }: BaseProps<T> & { mode?: "date" | "datetime"; minDate?: string; maxDate?: string }) {
  return (
    <FormField {...rest}>
      {({ id, invalid, describedBy, field }) => (
        <DateTimePicker
          id={id}
          mode={mode}
          value={(field.value as string | undefined) ?? ""}
          onChange={(value) => (field.onChange as (value: string) => void)(value)}
          invalid={invalid}
          describedBy={describedBy}
          disabled={disabled}
          placeholder={placeholder}
          minDate={minDate}
          maxDate={maxDate}
        />
      )}
    </FormField>
  );
}

export function FormTextarea<T extends FieldValues>({ placeholder, disabled, rows, ...rest }: BaseProps<T> & { rows?: number }) {
  return (
    <FormField {...rest}>
      {({ id, invalid, describedBy, field }) => (
        <Textarea
          {...(field as object)}
          id={id}
          placeholder={placeholder}
          disabled={disabled}
          rows={rows}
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

/** An on/off switch with its label beside it (a yes/no value such as "Active"). */
export function FormSwitch<T extends FieldValues>({ control, name, label, description, disabled, className }: Omit<BaseProps<T>, "placeholder">) {
  const text = useErrorText();

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const id = `field-${name.replace(/\./g, "-")}`;
        const message = text.field(fieldState.error?.message);
        return (
          <Field orientation="horizontal" data-invalid={fieldState.invalid || undefined} className={className}>
            <Switch
              id={id}
              checked={Boolean(field.value)}
              onCheckedChange={field.onChange}
              onBlur={field.onBlur}
              disabled={disabled}
              aria-invalid={fieldState.invalid}
              aria-describedby={message ? `${id}-error` : undefined}
            />
            <FieldContent>
              <FieldLabel htmlFor={id}>{label}</FieldLabel>
              {description ? <FieldDescription>{description}</FieldDescription> : null}
              {message ? <FieldError id={`${id}-error`} errors={[{ message }]} /> : null}
            </FieldContent>
          </Field>
        );
      }}
    />
  );
}

interface TerminologyProps<T extends FieldValues> extends BaseProps<T> {
  /** FHIR resource type and element path whose value set supplies the codes, e.g. "Organization" + "telecom.use". */
  resource: string;
  field: string;
}

/**
 * A FHIR `code` element (a plain string such as "home" or "email") chosen from its value set. The stored
 * value is the code; the shown text is looked up from the same value set.
 */
export function FormCode<T extends FieldValues>({ resource, field: element, placeholder, disabled, ...rest }: TerminologyProps<T>) {
  return (
    <FormField {...rest}>
      {({ id, invalid, describedBy, field }) => (
        <CodeControl
          id={id}
          invalid={invalid}
          describedBy={describedBy}
          resource={resource}
          element={element}
          placeholder={placeholder}
          disabled={disabled}
          value={(field.value as string | undefined) ?? ""}
          onChange={field.onChange as (code: string) => void}
        />
      )}
    </FormField>
  );
}

function CodeControl(props: {
  id: string;
  invalid: boolean;
  describedBy?: string;
  resource: string;
  element: string;
  placeholder?: string;
  disabled?: boolean;
  value: string;
  onChange: (code: string) => void;
}) {
  // The first page of the (small) value set tells the display text of the stored code. Same key as the picker, so one request.
  const lookup = useFieldConcepts(props.resource, props.element, "", props.value !== "");
  const display = lookup.data?.pages.flatMap((page) => page.concepts).find((c) => c.code === props.value)?.display;

  return (
    <ConceptPicker
      resource={props.resource}
      field={props.element}
      id={props.id}
      invalid={props.invalid}
      describedBy={props.describedBy}
      placeholder={props.placeholder}
      disabled={props.disabled}
      selected={props.value ? { code: props.value, display: display ?? props.value } : undefined}
      onPick={(concept) => props.onChange(concept?.code ?? "")}
    />
  );
}

/**
 * A FHIR CodeableConcept: any number of codes from the value set (each one a coding with its system, code and
 * display) and ONE free text of the user's own, independent of the codes (it is never filled in from them).
 * Both are optional; either can be used alone.
 */
export function FormConcept<T extends FieldValues>({ resource, field: element, placeholder, disabled, ...rest }: TerminologyProps<T>) {
  const t = useTranslations("fhirForm.concept");
  return (
    <FormField {...rest}>
      {({ id, invalid, describedBy, field }) => {
        const value = (field.value as CodeableConcept | undefined) ?? { coding: [], text: "" };
        const change = (next: CodeableConcept) => (field.onChange as (next: CodeableConcept) => void)(next);
        const same = (a: { system: string; code: string }, b: { system: string; code: string }) => a.system === b.system && a.code === b.code;

        return (
          <div className="space-y-2">
            {value.coding.length > 0 ? (
              <ul className="flex flex-wrap gap-1.5">
                {value.coding.map((coding, index) => {
                  const name = coding.display || coding.code;
                  return (
                    <li key={`${coding.system}|${coding.code}|${index}`}>
                      <Badge variant="secondary" className="h-6 gap-1.5 ps-2.5 pe-1">
                        <span className="truncate">{name}</span>
                        {coding.display && coding.code ? <span className="text-muted-foreground">{coding.code}</span> : null}
                        {disabled ? null : (
                          <button
                            type="button"
                            aria-label={t("remove", { name })}
                            className="inline-flex size-4 items-center justify-center rounded-full hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                            onClick={() => change({ ...value, coding: value.coding.filter((_, i) => i !== index) })}
                          >
                            <XIcon className="size-3" />
                          </button>
                        )}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <ConceptPicker
              resource={resource}
              field={element}
              id={id}
              invalid={invalid}
              describedBy={describedBy}
              placeholder={placeholder ?? t("add")}
              disabled={disabled}
              isSelected={(concept) => value.coding.some((coding) => same(coding, concept))}
              onPick={(concept) => {
                if (!concept || value.coding.some((coding) => same(coding, concept))) return;
                change({ ...value, coding: [...value.coding, { system: concept.system, code: concept.code, display: concept.display }] });
              }}
            />
            <Input
              value={value.text}
              disabled={disabled}
              maxLength={300}
              placeholder={t("text")}
              aria-label={t("textLabel")}
              onChange={(event) => change({ ...value, text: event.target.value })}
            />
          </div>
        );
      }}
    </FormField>
  );
}

/** A single FHIR Coding (system, code, display) chosen from its value set, for elements typed `Coding` such as `Location.operationalStatus`. */
export function FormCoding<T extends FieldValues>({ resource, field: element, placeholder, disabled, ...rest }: TerminologyProps<T>) {
  return (
    <FormField {...rest}>
      {({ id, invalid, describedBy, field }) => {
        const value = (field.value as Coding | undefined) ?? { system: "", code: "", display: "" };
        return (
          <ConceptPicker
            resource={resource}
            field={element}
            id={id}
            invalid={invalid}
            describedBy={describedBy}
            placeholder={placeholder}
            disabled={disabled}
            selected={value.code ? { code: value.code, display: value.display || value.code } : undefined}
            onPick={(concept) =>
              (field.onChange as (next: Coding) => void)(concept ? { system: concept.system, code: concept.code, display: concept.display } : { system: "", code: "", display: "" })
            }
          />
        );
      }}
    </FormField>
  );
}
