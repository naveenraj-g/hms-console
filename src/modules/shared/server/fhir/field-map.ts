/**
 * Helpers to build a `fieldMap` (see graphql-client): where a FHIR error that names an element lands on a form.
 * Keys are FHIR paths without the resource type, list indexes are `*` (carried into the form path in order).
 */

/** `from.k` -> `to.k` for each key, so a FHIR datatype's elements land on the form row's inputs. */
export const elements = (from: string, to: string, keys: string[]): Record<string, string> =>
  Object.fromEntries(keys.map((key) => [`${from}.${key}`, `${to}.${key}`]));

export const PERIOD_KEYS = ["period.start", "period.end"];
export const TELECOM_KEYS = ["system", "value", "use", "rank", ...PERIOD_KEYS];
export const ADDRESS_KEYS = ["use", "type", "text", "city", "district", "state", "postalCode", "country", ...PERIOD_KEYS];
export const IDENTIFIER_KEYS = ["use", "system", "value", ...PERIOD_KEYS];
