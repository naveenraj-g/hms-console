import { z } from "zod";

/** SNOMED code of the category "Imaging" (ServiceRequest category value set): those orders belong to Radiology. */
export const IMAGING_CODE = "363679005";

/** Whether an order belongs on the Radiology desk: its category is Imaging (by code, else by the words of a typed category). */
export const isImaging = (category: { code: string; text: string }): boolean =>
  category.code ? category.code === IMAGING_CODE : /\b(imaging|radiolog)/i.test(category.text);

/** The billing desk names the order it charged by this identifier (system, then the ServiceRequest id as the value). */
export const CHARGE_SYSTEM = "urn:hms:charge";

/**
 * Where the order is in the billing, from the billing desk's charges and invoices: nothing charged yet, charged or invoiced
 * but not paid, or paid. `unknown` when the records could not be read: the desk then treats it as not paid.
 */
/** The payment states a table can be filtered by (`unknown` is not offered: it only means the billing records could not be read). */
export const PAYMENT_STATES = ["not-billed", "awaiting", "paid"] as const;
export type PaymentState = "not-billed" | "awaiting" | "paid" | "unknown";

/** The laboratory's answer to an order. */
export type LabAnswer = "accepted" | "rejected";

export interface LabResponse {
  taskId: string;
  status: LabAnswer;
  /** Why it was declined. */
  reason: string;
  /** The technician who answered (the name saved on the Task). */
  by: string;
  at: string;
}

/** One test a doctor ordered, as the laboratory sees it. */
export interface LabOrder {
  id: string;
  test: string;
  /** The LOINC code the order carries (empty for an order typed by hand), used to find the test's definition. */
  testCode: string;
  category: { code: string; text: string };
  priority: string;
  reason: string;
  instruction: string;
  note: string;
  orderedAt: string;
  /** `age` is the age in years, as text; empty when the patient has no birth date. */
  patient: { id: string; name: string; identifier: string; gender: string; age: string };
  doctor: string;
  /** The order is finished: its report is final. */
  completed: boolean;
  /** Null while nobody has answered. */
  response: LabResponse | null;
  /** Strict prepay: an order is accepted only when this is `paid`. Read only where the page needs it, else `unknown`. */
  payment: PaymentState;
}

/** What the browser sends: accept an order, or decline it with the reason. */
export const RespondToOrderSchema = z
  .object({
    requestId: z.string().min(1).max(64),
    decision: z.enum(["accepted", "rejected"]),
    reason: z.string().trim().max(300).default(""),
  })
  .refine((value) => value.decision === "accepted" || value.reason.length > 0, { path: ["reason"], message: "validation.required" });
export type RespondToOrderInput = z.infer<typeof RespondToOrderSchema>;
