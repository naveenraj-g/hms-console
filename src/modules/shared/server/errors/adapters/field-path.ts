/**
 * Turns an upstream field path ("Patient.name[0].family", "body.names.0.family") into a form field
 * path ("names.0.family"). Framework-free.
 *
 * Steps: list indexes `[0]` become `.0`; a leading FHIR resource type ("Patient.") is dropped; then
 * `fieldMap` (see FieldMapOptions) is applied. Returns undefined when `fieldMap` is given and has no
 * entry for the path.
 */
export function toFormPath(raw: string, fieldMap?: Record<string, string>): string | undefined {
  const normalized = raw
    .replace(/\[(\d+)\]/g, ".$1")
    .replace(/^[A-Z][A-Za-z]*\./, "")
    .replace(/^\.+|\.+$/g, "");
  if (!normalized) return undefined;
  if (!fieldMap) return normalized;

  if (normalized in fieldMap) return fieldMap[normalized];

  // Try the same path with each list index replaced by `*`, and carry the indexes into the result.
  const indexes: string[] = [];
  const template = normalized
    .split(".")
    .map((segment) => {
      if (!/^\d+$/.test(segment)) return segment;
      indexes.push(segment);
      return "*";
    })
    .join(".");
  const target = fieldMap[template];
  if (target === undefined) return undefined;

  let next = 0;
  return target.replace(/\*/g, () => indexes[next++] ?? "0");
}
