/**
 * Building email HTML safely. Every value that comes from a person or a record (a name, a place) goes through
 * `escapeHtml`: a name such as `<b>Ravi</b>` or `A & B` must show as typed and never become markup.
 */

const ESCAPES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ESCAPES[character] ?? character);
}

/** Markup that is already safe (made by this file or a layout); `html` does not escape it again. */
export interface SafeHtml {
  readonly safeHtml: string;
}

export const raw = (markup: string): SafeHtml => ({ safeHtml: markup });

/**
 * Tagged template: html`<p>${name}</p>`. Plain values are escaped, `raw(...)` values are kept, arrays are joined.
 * Returns a string so it can be passed on or wrapped by a layout.
 */
export function html(strings: TemplateStringsArray, ...values: unknown[]): string {
  return strings.reduce((out, chunk, index) => {
    if (index === 0) return chunk;
    const value = values[index - 1];
    const text = Array.isArray(value) ? value.map(render).join("") : render(value);
    return out + text + chunk;
  }, "");
}

function render(value: unknown): string {
  if (value === null || value === undefined || value === false) return "";
  if (typeof value === "object" && "safeHtml" in (value as object)) return (value as SafeHtml).safeHtml;
  return escapeHtml(String(value));
}
