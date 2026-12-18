"use client";

import { useTranslations } from "next-intl";
import type { ActionError } from "@/modules/shared/entities/errors";

/** The sentence to show for a failed action: the reason the server gave, else the translated error code. */
export function useActionText() {
  const errors = useTranslations("errors");
  const t = useTranslations("practitioner.consultation");
  return (result: { serverError?: ActionError; validationErrors?: unknown } | undefined): string => {
    const error = result?.serverError;
    if (!error) return t("errors.generic");
    const base = error.detail ?? errors(`codes.${error.code}`);
    return error.reference ? `${base} (${errors("form.reference", { reference: error.reference })})` : base;
  };
}
