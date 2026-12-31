"use client";

import { useId, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ConceptPicker } from "@/modules/shared/client/terminology/concept-picker";
import { productOf } from "../../entities/medicine-dosage";
import { MedicationPicker } from "@/modules/shared/client/terminology/medication-picker";
import { OrderablePicker } from "@/modules/shared/client/terminology/orderable-picker";
import { orderableCategory } from "@/modules/shared/entities/terminology/orderable-services";
import { ITEM_FIELDS, type ItemData, type NoteKind } from "../../entities/note";
import { MedicineFields } from "./medicine-fields";

const LONG = new Set(["note", "patient_instruction"]);

/** Fields chosen from the terminology search (the FHIR field they are searched in) instead of typed. */
type Picked = { resource: string; field: string; keepCode: boolean };
const pickedFor = (kind: NoteKind, name: string): Picked | undefined => {
  if (kind === "service_request") {
    // The category keeps its code too: the laboratory sends imaging to Radiology by it.
    if (name === "category") return { resource: "ServiceRequest", field: "category", keepCode: true };
    if (name === "priority") return { resource: "ServiceRequest", field: "priority", keepCode: false };
  }
  if (kind === "medication_request") {
    // HL7's own value sets for these elements, from the terminology service; the code is what is saved.
    if (name === "priority") return { resource: "MedicationRequest", field: "priority", keepCode: false };
    if (name === "course_of_therapy") return { resource: "MedicationRequest", field: "courseOfTherapyType", keepCode: false };
  }
  return undefined;
};

/**
 * The fields of one entry (a diagnosis, a finding, a test or a medicine). Plain text: only the name is required.
 * `onSubmit` answers with an error sentence to show, or null when it worked.
 */
export function ItemForm({
  kind,
  initial,
  submitLabel,
  autoFocus,
  onSubmit,
  onCancel,
}: {
  kind: NoteKind;
  initial?: ItemData;
  submitLabel: string;
  autoFocus?: boolean;
  onSubmit: (data: ItemData) => Promise<string | null>;
  onCancel?: () => void;
}) {
  const t = useTranslations("practitioner.consultation.items");
  const formId = useId();
  const [values, setValues] = useState<ItemData>(initial ?? {});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const data = Object.fromEntries(Object.entries(values).map(([name, value]) => [name, value.trim()]).filter(([, value]) => value));
    if (!data.display) {
      setError(t("required"));
      return;
    }
    setBusy(true);
    setError(await onSubmit(data));
    setBusy(false);
  };

  const fields = ITEM_FIELDS[kind];
  return (
    <form onSubmit={submit} className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3" noValidate>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((name) => {
          const id = `${formId}-${name}`;
          const wide = name === "display" || LONG.has(name);
          const picked = pickedFor(kind, name);
          if (name === "dosage") return <MedicineFields key={name} values={values} onChange={setValues} disabled={busy} />;
          // A test is found in the clinic's own list (the LOINC code is kept beside the name); anything else can still be typed.
          if (kind === "service_request" && name === "display") {
            return (
              <div key={name} className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor={id} className="text-sm font-medium">
                  {t(`fields.${name as "display"}`)}
                </label>
                <OrderablePicker
                  id={id}
                  value={values.display ?? ""}
                  invalid={error === t("required") ? true : undefined}
                  onClear={() => {
                    const next = { ...values };
                    delete next.display;
                    delete next.display_code;
                    delete next.display_official;
                    setValues(next);
                  }}
                  onPick={(choice) => {
                    const next = { ...values };
                    delete next.display_code;
                    delete next.display_official;
                    if ("concept" in choice) {
                      const { concept } = choice;
                      next.display = concept.display;
                      next.display_code = concept.code;
                      // LOINC's own name goes on the coding; the everyday name above stays the order's text.
                      next.display_official = concept.officialName;
                      // The category follows from the test, so the doctor does not pick it.
                      if (concept.kind) {
                        const category = orderableCategory(concept.kind);
                        next.category = category.display;
                        next.category_code = category.code;
                      }
                    } else {
                      next.display = choice.text;
                    }
                    setValues(next);
                  }}
                />
              </div>
            );
          }
          // A medicine is found in the clinic's own list too (its code and code system are kept beside the name).
          if (kind === "medication_request" && name === "display") {
            return (
              <div key={name} className="flex flex-col gap-1.5 sm:col-span-2">
                <label htmlFor={id} className="text-sm font-medium">
                  {t(`fields.${name as "display"}`)}
                </label>
                <MedicationPicker
                  id={id}
                  value={values.display ?? ""}
                  invalid={error === t("required") ? true : undefined}
                  onClear={() => {
                    const next = { ...values };
                    for (const key of ["display", "display_code", "display_system", "display_official"]) delete next[key];
                    setValues(next);
                  }}
                  onPick={(choice) => {
                    const next = { ...values };
                    for (const key of ["display_code", "display_system", "display_official"]) delete next[key];
                    if ("medicine" in choice) {
                      const { medicine } = choice;
                      next.display = medicine.name;
                      next.display_code = medicine.code;
                      next.display_system = medicine.system;
                      // The code system's own wording goes on the coding; the clinic's name above stays the prescription's text.
                      next.display_official = medicine.officialName;
                      // A tablet or capsule is counted in tablets or capsules: the dose unit starts as that.
                      const product = productOf(medicine.name);
                      if (product && !next.dose_unit) next.dose_unit = product.form;
                    } else {
                      next.display = choice.text;
                    }
                    setValues(next);
                  }}
                />
              </div>
            );
          }
          if (picked) {
            const shown = values[name];
            return (
              <div key={name} className="flex flex-col gap-1.5">
                <label htmlFor={id} className="text-sm font-medium">
                  {t(`fields.${name as "display"}`)}
                </label>
                <ConceptPicker
                  id={id}
                  resource={picked.resource}
                  field={picked.field}
                  selected={shown ? { code: picked.keepCode ? (values[`${name}_code`] ?? shown) : shown, display: shown } : undefined}
                  onPick={(concept) => {
                    const next = { ...values };
                    delete next[name];
                    delete next[`${name}_code`];
                    if (concept) {
                      // A priority is saved as its code ("urgent"); a category as its name with the code beside it.
                      next[name] = picked.keepCode ? concept.display : concept.code;
                      if (picked.keepCode) next[`${name}_code`] = concept.code;
                    }
                    setValues(next);
                  }}
                />
              </div>
            );
          }
          return (
            <div key={name} className={wide ? "flex flex-col gap-1.5 sm:col-span-2" : "flex flex-col gap-1.5"}>
              <label htmlFor={id} className="text-sm font-medium">
                {t(`fields.${name as "display"}`)}
              </label>
              {LONG.has(name) ? (
                <Textarea id={id} rows={2} value={values[name] ?? ""} onChange={(event) => setValues({ ...values, [name]: event.target.value })} />
              ) : (
                <Input
                  id={id}
                  value={values[name] ?? ""}
                  autoFocus={autoFocus && name === "display"}
                  aria-invalid={name === "display" && error === t("required") ? true : undefined}
                  onChange={(event) => setValues({ ...values, [name]: event.target.value })}
                />
              )}
            </div>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>
          {submitLabel}
        </Button>
        {onCancel ? (
          <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
            {t("cancel")}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
