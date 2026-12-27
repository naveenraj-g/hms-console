"use client";

import { useRef } from "react";
import { useLocale, useTranslations } from "next-intl";
import { DownloadIcon, PrinterIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDateTime } from "@/modules/shared/client/datetime/use-date-time";
import { CLINIC } from "@/modules/shared/entities/clinic";
import { PAPER_CSS, printPaper } from "@/modules/shared/client/paper/paper";
import { humanizeCode } from "@/modules/shared/entities/humanize";
import type { Invoice } from "../entities/billing";
import { invoiceItems, type InvoicePatient } from "../entities/invoice-document";

/** One invoice, laid out to be read, printed or saved as a PDF. */
export function InvoiceDialog({ invoice, patient, money, onClose }: { invoice: Invoice; patient: InvoicePatient; money: (value: number) => string; onClose: () => void }) {
  const t = useTranslations("billing.bill.invoices.document");
  const years = useTranslations("billing.bill");
  const locale = useLocale();
  const clock = useDateTime();
  const paper = useRef<HTMLDivElement>(null);
  const paid = invoice.status === "balanced";
  const items = invoiceItems(invoice);
  const who = [patient.identifier, patient.gender ? humanizeCode(patient.gender) : "", patient.age ? years("years", { age: patient.age }) : ""].filter(Boolean).join(" · ");
  const print = () => {
    if (paper.current) printPaper(paper.current, t("fileName", { number: invoice.number }), locale);
  };

  return (
    <Dialog open onOpenChange={(open) => (open ? null : onClose())}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t("title", { number: invoice.number })}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        <div className="max-h-[65vh] overflow-auto rounded-lg border bg-muted/40 p-3">
          <div ref={paper}>
            <style>{PAPER_CSS}</style>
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
                  <p>{invoice.number}</p>
                </div>
              </header>

              <section className="paper-meta">
                <div>
                  <h3>{t("billedTo")}</h3>
                  <p className="paper-name">{patient.name}</p>
                  {who ? <p className="paper-small">{who}</p> : null}
                  <h3 style={{ marginTop: ".75rem" }}>{t("date")}</h3>
                  <p>{clock.dateTime(invoice.date)}</p>
                </div>
                <div className="paper-state">
                  {paid ? (
                    <>
                      <span className="paper-stamp">{t("paid")}</span>
                      {invoice.payment ? <p className="paper-small">{t("paidLine", { payment: invoice.payment, time: clock.dateTime(invoice.paidAt) })}</p> : null}
                    </>
                  ) : (
                    <p className="paper-wait">{t("waiting")}</p>
                  )}
                </div>
              </section>

              <table>
                <thead>
                  <tr>
                    <th scope="col">{t("item")}</th>
                    <th scope="col">{t("quantity")}</th>
                    <th scope="col">{t("rate")}</th>
                    <th scope="col">{t("amount")}</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.lines.map((line, index) => (
                    <tr key={line.chargeId || index}>
                      <td>{items[index].name}</td>
                      <td>{items[index].quantity}</td>
                      <td>{money(items[index].rate)}</td>
                      <td>{money(items[index].amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="paper-total">
                <span>{t("total")}</span>
                <span>{money(invoice.total)}</span>
              </div>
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
