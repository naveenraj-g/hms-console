"use client";

import { useTranslations } from "next-intl";
import { decodeMessageKey, type ActionError } from "@/modules/shared/entities";

/**
 * Turns error data into text in the user's language (the `errors` messages).
 *
 *  - `field(message)`: a field message. A message key ("validation.minLength|min=3", "fhir.required") is
 *    translated; a FHIR key may carry the server's own wording as `text`, which is appended as a note in
 *    brackets (that part is not translated). Anything else is shown as it is.
 *  - `code(error)`: the sentence for an ActionError's code, e.g. FORBIDDEN.
 */
export function useErrorText() {
  const t = useTranslations("errors");

  return {
    field(message: string | undefined): string | undefined {
      if (!message) return undefined;
      const decoded = decodeMessageKey(message);
      if (!decoded) return message;
      // Keys come from the validation messages we define; an unknown one falls back to plain text.
      const key = decoded.key as Parameters<typeof t>[0];
      if (!t.has(key)) return message;
      const sentence = t(key, decoded.params);
      return decoded.params.text ? `${sentence} ${t("fhir.note", { text: String(decoded.params.text) })}` : sentence;
    },
    code(error: Pick<ActionError, "code">): string {
      return t(`codes.${error.code}`);
    },
    reference(reference: string): string {
      return t("form.reference", { reference });
    },
  };
}
