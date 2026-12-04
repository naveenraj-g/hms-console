import { z } from "zod";
import { validationMessageForIssue, type ValidationIssue } from "./messages";

/**
 * Makes every Zod issue without its own message produce a validation message KEY (see messages.ts).
 * Global and idempotent: call it once on each side (server action client, client form hook) before
 * anything is parsed.
 */
export function configureZodMessages(): void {
  z.config({
    customError: (issue) => validationMessageForIssue(issue as unknown as ValidationIssue),
  });
}
