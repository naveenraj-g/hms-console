"use client";

import { CircleAlertIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import type { ActionError } from "@/modules/shared/entities";
import { useErrorText } from "./use-error-text";

/**
 * The error summary above a form: what went wrong in the user's language, the upstream reason when
 * there is one (`detail`, shown as given), and the reference number support can look up in the log.
 * Renders nothing without an error. It is an `alert`, so screen readers announce it when it appears.
 */
export function FormServerError({ error, className }: { error: ActionError | null | undefined; className?: string }) {
  const text = useErrorText();
  if (!error) return null;

  const showReference = error.reference && ["INTERNAL", "UPSTREAM_BAD_RESPONSE", "UPSTREAM_UNAVAILABLE"].includes(error.code);

  return (
    <Alert variant="destructive" className={className}>
      <CircleAlertIcon aria-hidden="true" />
      <AlertTitle>{text.code(error)}</AlertTitle>
      {error.detail || showReference ? (
        <AlertDescription>
          {error.detail ? <p>{error.detail}</p> : null}
          {showReference ? <p className="font-mono text-xs">{text.reference(error.reference!)}</p> : null}
        </AlertDescription>
      ) : null}
    </Alert>
  );
}
