import type { FieldPath, FieldValues } from "react-hook-form";

/** Joins form path parts ("contacts", 0, "name") into a typed field path ("contacts.0.name"). */
export function path<T extends FieldValues>(...parts: (string | number)[]): FieldPath<T> {
  return parts.join(".") as FieldPath<T>;
}
