import { encodeMessageKey } from "@/modules/shared/entities/validation/messages";
import { ValidationError } from "@/modules/shared/server/errors";

const isPlainObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * A pasted FHIR resource (text) to what the gateway's create mutation takes. Rules, in order:
 *  - it must be JSON, and one JSON object (a Bundle or a list is not accepted here);
 *  - its `resourceType` must be the one this screen creates (an Organization cannot be pasted into Patient);
 *  - `id` and `meta` are dropped: the server owns them, and the gateway's input type has no place for them.
 * Everything else is passed on untouched, so elements the forms do not cover (extensions, for example) are kept.
 * The FHIR server still validates the content; its answer comes back as errors naming the elements.
 * A failure is a field error on `json` (message keys under `errors.validation`), never the pasted text itself.
 */
export function parseFhirResourceJson(text: string, resourceType: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new ValidationError("The text is not valid JSON", { json: ["validation.invalidJson"] });
  }
  if (!isPlainObject(value)) {
    throw new ValidationError("The JSON is not a single resource", { json: ["validation.notAResource"] });
  }
  if (value.resourceType !== resourceType) {
    throw new ValidationError("Wrong resource type", { json: [encodeMessageKey("validation.wrongResourceType", { expected: resourceType })] });
  }
  const resource = { ...value };
  delete resource.id;
  delete resource.meta;
  return resource;
}
