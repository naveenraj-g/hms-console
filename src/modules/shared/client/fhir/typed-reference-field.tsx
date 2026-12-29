"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useController, type Control, type FieldPath, type FieldValues } from "react-hook-form";
import { NativeSelect } from "@/components/ui/native-select";
import { REFERENCE_TARGETS, referenceTypeOf, type ReferenceTargetType } from "@/modules/shared/entities/fhir";
import { ReferenceField } from "./reference-field";

/**
 * A reference that FHIR lets point at more than one kind of record (a care team member may be a practitioner,
 * a role, a patient...). The left side chooses the kind, the right side searches that kind. Changing the kind
 * clears the chosen record. With one kind there is no choice to show, so it is the plain picker.
 */
export function TypedReferenceField<T extends FieldValues>({
  control,
  name,
  label,
  description,
  types,
}: {
  control: Control<T>;
  name: string;
  label: ReactNode;
  description?: ReactNode;
  /** The kinds this element may point at, in the order offered. */
  types: readonly ReferenceTargetType[];
}) {
  const t = useTranslations("fhirForm.reference");
  const reference = useController({ control, name: `${name}.reference` as FieldPath<T> });
  const display = useController({ control, name: `${name}.display` as FieldPath<T> });
  const current = referenceTypeOf((reference.field.value as string | undefined) ?? "");
  const [chosen, setChosen] = useState<ReferenceTargetType>(() => (current && types.includes(current) ? current : types[0]));
  // A record loaded from the server (or a JSON import) decides the kind; the user's choice decides while it is empty.
  const type = current && types.includes(current) ? current : chosen;

  function change(next: ReferenceTargetType) {
    setChosen(next);
    reference.field.onChange("");
    display.field.onChange("");
  }

  return (
    <ReferenceField
      key={type}
      control={control}
      name={name}
      label={label}
      description={description}
      endpoint={REFERENCE_TARGETS[type]}
      leading={
        types.length > 1 ? (
          <NativeSelect
            aria-label={t("kind")}
            value={type}
            onChange={(event) => change(event.target.value as ReferenceTargetType)}
            className="w-40 shrink-0"
          >
            {types.map((item) => (
              <option key={item} value={item}>
                {t(`types.${item}`)}
              </option>
            ))}
          </NativeSelect>
        ) : undefined
      }
    />
  );
}
