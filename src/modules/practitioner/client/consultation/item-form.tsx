"use client";

import { useId, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ITEM_FIELDS, type ItemData, type NoteKind } from "../../entities/note";

const LONG = new Set(["note", "patient_instruction"]);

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
