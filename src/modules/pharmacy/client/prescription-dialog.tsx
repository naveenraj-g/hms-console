"use client";

import { useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { DownloadIcon, PrinterIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { PAPER_CSS, printPaper } from "@/modules/shared/client/paper/paper";
import { CLINIC } from "@/modules/shared/entities/clinic";
import type { Prescription, PrescriptionPatient } from "../entities/pharmacy";

/** What belongs to the prescription paper only; the page, header and table styles are the shared paper's. */
const RX_CSS = `
.rx-list{margin:1.1rem 0 0;padding:0;list-style:none}
.rx-item{padding:.8rem 0;border-bottom:1px solid var(--rule);break-inside:avoid}
.rx-top{display:flex;justify-content:space-between;gap:1rem;align-items:baseline}
.rx-name{margin:0;font-size:1.02rem;font-weight:650}
.rx-qty{margin:0;flex:none;font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}
.rx-how{margin:.25rem 0 0}
.rx-note{margin:.3rem 0 0;font-size:.85rem;color:var(--muted)}
.rx-note b{font-weight:600;color:var(--ink)}
.rx-flag{margin:.3rem 0 0;font-size:.85rem;font-weight:600;color:#8a5a00}
`;

/** The quantity line of one medicine: what the pharmacy gave (against what was asked), or what was asked if nothing is decided. */
function quantityLine(item: Prescription, t: ReturnType<typeof useTranslations>): string {
  const dispense = item.dispense;
  const unit = dispense?.unit || item.unit || item.requestedUnit;
  if (dispense && dispense.quantity > 0) {
    return item.requestedQuantity > 0 && item.requestedQuantity !== dispense.quantity
      ? t("givenOfAsked", { given: dispense.quantity, asked: item.requestedQuantity, unit })
      : t("give", { count: dispense.quantity, unit });
  }
  if (!dispense && item.requestedQuantity > 0) return t("total", { count: item.requestedQuantity, unit: item.requestedUnit });
  return "";
}

/** A prescription paper for the medicines the pharmacist chose, to read, print or save as a PDF. */
export function PrescriptionDialog({ patient, items, onClose }: { patient: PrescriptionPatient; items: Prescription[]; onClose: () => void }) {
  const t = useTranslations("pharmacy.prescriptions.document");
  const locale = useLocale();
  const clock = useDateTime();
  const paper = useRef<HTMLDivElement>(null);
  const doctors = [...new Set(items.map((item) => item.doctor).filter(Boolean))].join(", ");
  const newest = items.map((item) => item.orderedAt).filter(Boolean).sort().at(-1) ?? "";
  const print = () => {
    if (paper.current) printPaper(paper.current, t("fileName", { name: patient.name }), locale);
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("title", { name: patient.name })}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[65vh] overflow-auto rounded-lg border bg-muted/40 p-3">
          <div ref={paper}>
            <style>{PAPER_CSS + RX_CSS}</style>
            <article className="paper">
              <header className="paper-head">
                <div>
                  <p className="paper-clinic">{CLINIC.name}</p>
                  {CLINIC.addressLines.map((line) => (
                    <p key={line} className="paper-small">
                      {line}
                    </p>
                  ))}
                  <p className="paper-small">{t("phone", { phone: CLINIC.phoneDisplay })}</p>
                </div>
                <div className="paper-id">
                  <h2>{t("heading")}</h2>
                  <p>{newest ? clock.date(newest) : ""}</p>
                </div>
              </header>

              <section className="paper-meta">
                <div>
                  <h3>{t("patient")}</h3>
                  <p className="paper-name">{patient.name}</p>
                  {patient.details ? <p className="paper-small">{patient.details}</p> : null}
                </div>
                <div className="paper-state">
                  {doctors ? (
                    <>
                      <h3>{t("prescribedBy")}</h3>
                      <p className="paper-name">{doctors}</p>
                    </>
                  ) : null}
                </div>
              </section>

              <ol className="rx-list">
                {items.map((item) => {
                  const dispense = item.dispense;
                  const held = dispense?.status === "on-hold" || dispense?.status === "declined";
                  const quantity = quantityLine(item, t);
                  return (
                    <li key={item.id} className="rx-item">
                      <div className="rx-top">
                        <p className="rx-name">{item.name}</p>
                        {quantity ? <p className="rx-qty">{quantity}</p> : null}
                      </div>
                      {item.directions ? <p className="rx-how">{item.directions}</p> : null}
                      {item.instruction ? (
                        <p className="rx-note">
                          <b>{t("note")}:</b> {item.instruction}
                        </p>
                      ) : null}
                      {held ? <p className="rx-flag">{[dispense.status === "on-hold" ? t("onHold") : t("declined"), dispense.reason].filter(Boolean).join(": ")}</p> : null}
                      {!held && dispense?.reason ? <p className="rx-note">{t("reasonLine", { reason: dispense.reason })}</p> : null}
                    </li>
                  );
                })}
              </ol>
              <p className="paper-foot">{t("thanks")}</p>
            </article>
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{t("downloadHint")}</p>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            {t("close")}
          </Button>
          <Button type="button" variant="outline" onClick={print}>
            <DownloadIcon aria-hidden="true" />
            {t("download")}
          </Button>
          <Button type="button" onClick={print}>
            <PrinterIcon aria-hidden="true" />
            {t("print")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
