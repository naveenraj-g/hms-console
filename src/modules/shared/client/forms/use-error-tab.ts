"use client";

import { useState } from "react";

/**
 * For a form split into tabs: which tabs hold a field with an error, and a jump to the first of them
 * after a submit is rejected (by the browser's validation or by the server).
 *
 * `fields` lists the form fields of each tab, `order` is the tab order. Pass the form's `formState`
 * (read `errors` and `submitCount` from it during render so the form re-renders on change), the server error
 * (a new one counts as a rejected submit) and the tab setter. The jump happens while rendering, when the
 * submit count or the server error changes (React's "adjust state when a value changes" pattern), so the
 * user's own tab changes are never overridden.
 */
export function useErrorTab<Tab extends string>(
  order: readonly Tab[],
  fields: Record<Tab, readonly string[]>,
  formState: { errors: object; submitCount: number },
  serverError: unknown,
  setTab: (tab: Tab) => void,
): Set<Tab> {
  const errors = formState.errors as Record<string, unknown>;
  const withErrors = new Set(order.filter((tab) => fields[tab].some((field) => errors[field])));

  const [seen, setSeen] = useState({ submitCount: formState.submitCount, serverError });
  if (seen.submitCount !== formState.submitCount || seen.serverError !== serverError) {
    setSeen({ submitCount: formState.submitCount, serverError });
    const first = order.find((tab) => withErrors.has(tab));
    if (first) setTab(first);
  }

  return withErrors;
}
