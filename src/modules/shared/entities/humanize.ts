/**
 * Shows a code the way the server sent it, made readable: hyphens and underscores become spaces and the first
 * letter is a capital ("entered-in-error" -> "Entered in error", "WALKIN" -> "Walkin"). It translates nothing:
 * use it for FHIR codes (status, gender, type, priority) so a new value shows up without a code change.
 */
export function humanizeCode(value: string | null | undefined): string {
  const words = (value ?? "").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
