import "server-only";
import type { Locale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { escapeHtml, html, raw } from "./html";

/**
 * The one frame every clinic email sits in: a band with the clinic's name, a white card for the message and a
 * quiet footer with the address and phone. Email programs ignore most modern CSS, so this is the old reliable
 * kind: tables, inline styles, a system font. Colours are fixed hex (an email cannot read our theme tokens).
 */
const BRAND = "#0f766e"; // teal, the product's default accent
const INK = "#1f2933";
const MUTED = "#64707d";
const PAGE = "#f3f5f6";
const FONT = "-apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export interface DetailRow {
  label: string;
  value: string;
}

/** A label and value list (doctor, place, date ...), as a table that survives every mail program. */
export function detailsTable(rows: DetailRow[]): string {
  const body = rows
    .map(
      (row) => html`<tr>
        <td style="padding:8px 16px 8px 0;color:${MUTED};font-size:14px;vertical-align:top;white-space:nowrap;">${row.label}</td>
        <td style="padding:8px 0;color:${INK};font-size:15px;font-weight:600;vertical-align:top;">${row.value}</td>
      </tr>`,
    )
    .join("");
  return html`<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;margin:20px 0;border-top:1px solid #e3e8eb;border-bottom:1px solid #e3e8eb;">${raw(body)}</table>`;
}

export const paragraph = (text: string): string =>
  html`<p style="margin:0 0 16px;color:${INK};font-size:15px;line-height:1.6;">${text}</p>`;

export interface EmailFrame {
  locale: Locale;
  /** The text shown in the inbox list next to the subject; hidden in the message itself. */
  preheader: string;
  /** The message's own markup (made with `html`, `paragraph`, `detailsTable`). */
  bodyHtml: string;
  /** The same message in plain text, for programs that do not show HTML. */
  bodyText: string;
}

export interface EmailDocument {
  html: string;
  text: string;
}

export async function emailDocument(frame: EmailFrame): Promise<EmailDocument> {
  const t = await getTranslations({ locale: frame.locale, namespace: "notices.layout" });
  const clinic = t("clinicName");
  const address = [t("addressLine1"), t("addressLine2")];
  const phone = t("phone");

  const document = html`<!doctype html>
<html lang="${frame.locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${clinic}</title>
</head>
<body style="margin:0;padding:0;background:${PAGE};font-family:${FONT};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${PAGE};">${frame.preheader}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${PAGE};">
<tr><td align="center" style="padding:24px 12px;">
  <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">
    <tr><td style="background:${BRAND};padding:20px 28px;border-radius:8px 8px 0 0;color:#ffffff;font-size:18px;font-weight:700;letter-spacing:0.2px;">${clinic}</td></tr>
    <tr><td style="background:#ffffff;padding:28px;border-radius:0 0 8px 8px;">${raw(frame.bodyHtml)}</td></tr>
    <tr><td style="padding:18px 8px 0;color:${MUTED};font-size:12px;line-height:1.6;text-align:center;">
      ${address.join(", ")}<br>${t("phoneLabel")}: ${phone}<br>${t("automatic")}
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

  const text = [frame.bodyText, "", "--", clinic, address.join(", "), `${t("phoneLabel")}: ${phone}`, t("automatic")].join("\n");
  return { html: document, text };
}

/** Plain-text twin of `detailsTable`. */
export const detailsText = (rows: DetailRow[]): string => rows.map((row) => `${row.label}: ${row.value}`).join("\n");

export { escapeHtml };
