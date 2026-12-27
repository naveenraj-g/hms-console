/**
 * A page of paper (invoice, prescription). It carries its own style sheet and plain colours (not the app's theme tokens) because the same markup
 * is printed from an empty frame, where the app's styles do not exist, and paper is white in dark mode too.
 */
export const PAPER_CSS = `
.paper{--ink:#18302d;--muted:#5c6c69;--rule:#d7dfdd;--accent:#0f6b63;box-sizing:border-box;max-width:44rem;margin:0 auto;padding:2rem 2.25rem 1.75rem;background:#fff;color:var(--ink);font:14px/1.55 ui-sans-serif,system-ui,"Segoe UI",Roboto,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.paper *{box-sizing:border-box}
.paper-head{display:flex;justify-content:space-between;gap:1.5rem;align-items:flex-start;padding-bottom:1.1rem;border-bottom:2px solid var(--ink)}
.paper-clinic{margin:0;font-size:1.2rem;line-height:1.25;font-weight:650;letter-spacing:-.01em}
.paper-small{margin:.15rem 0 0;font-size:.8rem;color:var(--muted)}
.paper-id{text-align:right;flex:none}
.paper-id h2{margin:0;font-size:.8rem;font-weight:500;color:var(--muted)}
.paper-id p{margin:0;font-size:1.25rem;font-weight:650;font-variant-numeric:tabular-nums;white-space:nowrap}
.paper-meta{display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;padding:1.1rem 0}
.paper-meta h3{margin:0 0 .15rem;font-size:.78rem;font-weight:500;color:var(--muted)}
.paper-meta p{margin:0}
.paper-name{font-size:1.05rem;font-weight:600}
.paper-state{position:relative;text-align:right}
.paper-stamp{display:inline-block;margin-top:.35rem;padding:.1rem .7rem;border:2px solid var(--accent);border-radius:.35rem;color:var(--accent);font-size:1.05rem;font-weight:700;letter-spacing:.04em;transform:rotate(-4deg)}
.paper-wait{font-weight:600;color:#8a5a00}
.paper table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}
.paper th{padding:.45rem 0;border-bottom:1px solid var(--ink);font-size:.78rem;font-weight:600;text-align:right;color:var(--muted)}
.paper td{padding:.6rem 0;border-bottom:1px solid var(--rule);text-align:right;vertical-align:top}
.paper th:first-child,.paper td:first-child{text-align:left;padding-right:1rem}
.paper td:first-child{font-weight:550}
.paper-total{display:flex;justify-content:space-between;align-items:baseline;margin-top:.9rem;padding-top:.7rem;border-top:2px solid var(--ink);font-size:1.15rem;font-weight:700;font-variant-numeric:tabular-nums}
.paper-foot{margin:1.6rem 0 0;font-size:.8rem;color:var(--muted)}
@media (max-width:30rem){.paper{padding:1.25rem}.paper-head,.paper-meta{display:block}.paper-id,.paper-state{text-align:left;margin-top:.75rem}}
`;

/** Prints a paper from an empty frame, so nothing else on the page comes with it. */
export function printPaper(paper: HTMLElement, title: string, language: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
  document.body.append(frame);
  const doc = frame.contentDocument;
  const win = frame.contentWindow;
  if (!doc || !win) {
    frame.remove();
    return;
  }
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><style>@page{margin:12mm}body{margin:0}</style></head><body></body></html>`);
  doc.close();
  doc.documentElement.lang = language;
  // The title becomes the suggested file name when the invoice is saved as a PDF ("Bill INV-210003").
  doc.title = title;
  doc.body.innerHTML = paper.outerHTML;
  win.addEventListener("afterprint", () => frame.remove());
  win.focus();
  win.print();
}

