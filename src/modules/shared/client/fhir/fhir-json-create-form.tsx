"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useAction, type SingleInputActionFn } from "next-safe-action/hooks";
import type { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import type { ActionError } from "@/modules/shared/entities";
import type { TFhirJsonImport } from "@/modules/shared/entities/fhir";
import { FormActions } from "../forms/form-actions";
import { FormServerError } from "../forms/form-server-error";
import { useErrorText } from "../forms/use-error-text";

/**
 * "Create from FHIR JSON": paste one FHIR R4 resource and create it, as an alternative to the form. The action
 * takes `{ json }` (`FhirJsonImportSchema`) and does every check on the server; this component only shows what
 * comes back. Because there is no form to put errors on, the FHIR server's complaints are listed with the
 * element they name (`name.0.given`), under the text box. The caller passes the texts it owns (button labels,
 * an example for the box) and what happens after success.
 */
export function FhirJsonCreateForm<
  ServerError extends ActionError | undefined,
  Schema extends z.ZodType<TFhirJsonImport, TFhirJsonImport>,
  ShapedErrors,
  Data,
>({
  action,
  onSuccess,
  placeholder,
  submit,
  submitting,
  cancel,
  cancelHref,
}: {
  action: SingleInputActionFn<ServerError, Schema, ShapedErrors, Data>;
  onSuccess: (data: Data) => void;
  /** An example resource shown in the empty box. */
  placeholder: string;
  submit: string;
  submitting: string;
  cancel: string;
  cancelHref: string;
}) {
  const t = useTranslations("fhirForm.json");
  const text = useErrorText();
  const [json, setJson] = useState("");
  const [failure, setFailure] = useState<ActionError | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const { execute, isPending } = useAction(action, {
    onExecute: () => setFailure(null),
    onSuccess: ({ data }) => onSuccess(data as Data),
    onError: ({ error }) => {
      const serverError = error.serverError as ActionError | undefined;
      const invalid = (error.validationErrors as { json?: { _errors?: string[] } } | undefined)?.json?._errors;
      setFailure(serverError ?? (invalid ? { code: "INVALID_INPUT", fieldErrors: { json: invalid } } : { code: "NETWORK" }));
    },
  });

  const messages = [localError, ...(failure?.fieldErrors?.json ?? [])].flatMap((message) => text.field(message ?? undefined) ?? []);
  // The elements the FHIR server named (everything except our own `json` field), each with its path.
  const issues = Object.entries(failure?.fieldErrors ?? {}).filter(([path]) => path !== "json");
  const general = failure ? { ...failure, fieldErrors: undefined } : null;
  // A refused paste is already explained under the box, so the general alert would only repeat "invalid input".
  const showGeneral = general && !(general.code === "INVALID_INPUT" && !general.detail);

  function format() {
    try {
      setJson(JSON.stringify(JSON.parse(json), null, 2));
      setLocalError(null);
    } catch {
      setLocalError("validation.invalidJson");
    }
  }

  function submitJson(event: FormEvent) {
    event.preventDefault();
    if (!json.trim()) {
      setLocalError("validation.required");
      return;
    }
    setLocalError(null);
    execute({ json } as never);
  }

  return (
    <form onSubmit={submitJson} noValidate className="flex flex-col gap-6" aria-busy={isPending}>
      {showGeneral ? <FormServerError error={general} /> : null}
      <Field data-invalid={messages.length > 0 || issues.length > 0 || undefined}>
        <FieldLabel htmlFor="field-json">{t("label")}</FieldLabel>
        <Textarea
          id="field-json"
          value={json}
          onChange={(event) => {
            setJson(event.target.value);
            setLocalError(null);
          }}
          placeholder={placeholder}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          dir="ltr"
          aria-invalid={messages.length > 0 || issues.length > 0}
          aria-describedby="field-json-help"
          className="max-h-[60vh] min-h-72 overflow-auto font-mono text-xs"
        />
        <FieldDescription id="field-json-help">{t("help")}</FieldDescription>
        {messages.length > 0 ? <FieldError errors={messages.map((message) => ({ message }))} /> : null}
      </Field>

      {issues.length > 0 ? (
        <div role="alert" className="rounded-lg border border-destructive/40 p-4 text-sm">
          <p className="font-medium text-destructive">{t("issuesTitle")}</p>
          <ul className="mt-2 flex flex-col gap-1.5">
            {issues.flatMap(([path, list]) =>
              list.map((message, index) => (
                <li key={`${path}-${index}`}>
                  <code className="font-mono text-xs">{path}</code>
                  <span className="text-muted-foreground"> {text.field(message)}</span>
                </li>
              )),
            )}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <FormActions isPending={isPending} submit={submit} submitting={submitting} cancel={cancel} cancelHref={cancelHref} />
        <Button type="button" variant="outline" className="ms-auto" onClick={format} disabled={isPending || !json.trim()}>
          {t("format")}
        </Button>
      </div>
    </form>
  );
}
