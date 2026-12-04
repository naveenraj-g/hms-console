"use client";

import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useHookFormAction } from "@next-safe-action/adapter-react-hook-form/hooks";
import type { SingleInputActionFn } from "next-safe-action/hooks";
import type { FieldValues, Path, UseFormProps, UseFormReturn } from "react-hook-form";
import type { z } from "zod";
import { configureZodMessages } from "@/modules/shared/entities/validation/zod-config";
import type { ActionError } from "@/modules/shared/entities";
import { useErrorText } from "./use-error-text";

// Validation messages become translation keys (see entities/validation/messages.ts), in the browser too.
configureZodMessages();

/** A form schema: an object schema whose input and output are plain field values. */
type FormSchema = z.ZodType<FieldValues, FieldValues>;

export interface UseActionFormOptions<Schema extends FormSchema, Data> {
  /** Initial values. Pass every field (empty string, [], false): React Hook Form needs them to stay controlled. */
  defaultValues: UseFormProps<z.input<Schema>, unknown, z.output<Schema>>["defaultValues"];
  /** Runs after the action succeeded. */
  onSuccess?: (data: Data) => void;
  /** Validate on `onSubmit` (default), or earlier. */
  mode?: UseFormProps["mode"];
}

/**
 * A form wired to a server action, with errors handled in one way everywhere:
 *
 *  - the SAME Zod schema validates in the browser (before anything is sent) and on the server;
 *  - if the server's validation disagrees, its field errors are put on the fields, nested paths and
 *    array rows included ("contacts.0.phone");
 *  - errors the server reports itself (a conflict, the FHIR server's refusal, no permission, ...) arrive as
 *    an `ActionError`: its `fieldErrors` go on the fields, and `serverError` holds the rest for
 *    `<FormServerError>` to show above the form, with the reference number for support;
 *  - a request that never reached the server (offline) becomes the NETWORK error;
 *  - the first invalid field is focused after a failed submit.
 *
 * Success feedback (toast, redirect, closing a sheet) is up to `onSuccess`.
 *
 * @example
 *   const { form, handleSubmitWithAction, serverError, isPending } =
 *     useActionForm(createThingAction, CreateThingSchema, { defaultValues: { name: "" } });
 */
export function useActionForm<ServerError extends ActionError | undefined, Schema extends FormSchema, ShapedErrors, Data>(
  action: SingleInputActionFn<ServerError, Schema, ShapedErrors, Data>,
  schema: Schema,
  options: UseActionFormOptions<Schema, Data>,
) {
  const [serverError, setServerError] = useState<ActionError | null>(null);
  const formRef = useRef<UseFormReturn<FieldValues> | null>(null);
  const text = useErrorText();

  // The resolver and the action share `schema`; TypeScript cannot see that through the generics.
  const result = useHookFormAction(action, zodResolver(schema) as never, {
    formProps: { defaultValues: options.defaultValues, mode: options.mode } as never,
    actionProps: {
      onExecute: () => setServerError(null),
      onSuccess: ({ data }) => options.onSuccess?.(data as Data),
      onError: ({ error }) => {
        const form = formRef.current;
        const failure = error.serverError as ActionError | undefined;

        if (failure) {
          // Field errors the server found itself (for example the FHIR server naming an element). A message
          // may only go on a field that is on screen: otherwise nobody would ever see it, so it joins the
          // general detail above the form instead.
          const unplaced: string[] = [];
          for (const [path, messages] of Object.entries(failure.fieldErrors ?? {})) {
            if (document.getElementById(`field-${path.replace(/\./g, "-")}`)) {
              form?.setError(path as Path<FieldValues>, { type: "server", message: messages[0] });
            } else {
              unplaced.push(...messages.map((message) => text.field(message) ?? message));
            }
          }
          const detail = [failure.detail, ...unplaced].filter(Boolean).join("; ");
          setServerError({ ...failure, ...(detail && { detail }) });
        } else if (error.validationErrors) {
          // The adapter puts these on the fields; the summary says why the form was not accepted.
          setServerError({ code: "INVALID_INPUT" });
        } else if (error.thrownError) {
          // The call itself failed: offline, dropped, or the server could not be reached.
          setServerError({ code: "NETWORK" });
        }

        // After React has drawn the errors, move focus to the first field that has one.
        requestAnimationFrame(() => {
          document.querySelector<HTMLElement>('form [aria-invalid="true"]')?.focus();
        });
      },
    },
  });

  useEffect(() => {
    formRef.current = result.form as unknown as UseFormReturn<FieldValues>;
  });

  return {
    ...result,
    /** The failure to show above the form (null when none). */
    serverError,
    /** True while the action runs. */
    isPending: result.action.isPending,
  };
}
