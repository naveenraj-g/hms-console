import type { Invoice } from "./billing";

/** Who the invoice is made out to. */
export interface InvoicePatient {
  name: string;
  identifier: string;
  gender: string;
  age: string;
}

/** One printed line: what was charged, how many, the price of one, and the amount. */
export interface InvoiceItem {
  name: string;
  /** The count as printed: "1" for a test, "6 tablet" for a medicine. */
  quantity: string;
  count: number;
  rate: number;
  amount: number;
}

/**
 * The lines of an invoice as a bill shows them. The invoice keeps one text per line ("Paracetamol 500 mg tablet x 6 tablet"
 * for a medicine, the test's name for a test) and the amount it was charged, so the count is read from that text and the
 * price of one is worked out from the amount (a changed price is already in the amount).
 */
export function invoiceItems(invoice: Invoice): InvoiceItem[] {
  return invoice.lines.map((line) => {
    const match = /^(.*) × (\d+(?:\.\d+)?)(?: (.+))?$/.exec(line.test);
    if (!match) return { name: line.test, quantity: "1", count: 1, rate: line.amount, amount: line.amount };
    const count = Number(match[2]);
    const unit = match[3] ?? "";
    return {
      name: match[1],
      quantity: unit ? `${match[2]} ${unit}` : match[2],
      count,
      rate: count > 0 ? Math.round((line.amount / count) * 100) / 100 : line.amount,
      amount: line.amount,
    };
  });
}
