import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ConflictError, NotFoundError, ValidationError } from "@/modules/shared/server/errors";
import { isFhirId, type AddMedicinesToBillInput, type AddToBillInput, type GenerateInvoiceInput, type MarkPaidInput, type PatientBilling, type RemoveChargeInput, type SetPriceInput } from "../../../entities/billing";
import type { BillingService } from "../../domain/billing.service";

/** The patient's orders with prices, their charges and their invoices. */
export const getPatientBillingUseCase =
  (service: BillingService) =>
  async (actor: Actor, patientId: string): Promise<PatientBilling> => {
    if (!isFhirId(patientId)) throw new NotFoundError("This patient was not found");
    return service.read(actor, patientId);
  };

/** Puts the chosen orders on the bill: one `planned` charge each, priced from the clinic's price definition. */
export const addToBillUseCase =
  (service: BillingService) =>
  async (actor: Actor, input: AddToBillInput): Promise<void> => {
    const { orders } = await service.read(actor, input.patientId);
    const chosen = [...new Set(input.orderIds)].map((id) => {
      const order = orders.find((item) => item.id === id);
      if (!order) throw new NotFoundError("One of the orders was not found for this patient");
      if (order.state !== "not-charged") throw new ConflictError(`${order.test} is already on a bill`);
      if (!order.price) throw new ConflictError(`${order.test} has no price set`);
      return order;
    });
    await service.addToBill(actor, input.patientId, chosen);
  };

/**
 * Puts the chosen medicines on the bill: one `planned` charge each, for the units the PHARMACIST prepared (the dispense), priced
 * per unit from the clinic's price file. A medicine the pharmacy has not prepared, or holds or declined, cannot be charged.
 */
export const addMedicinesToBillUseCase =
  (service: BillingService) =>
  async (actor: Actor, input: AddMedicinesToBillInput): Promise<void> => {
    const { medicines } = await service.read(actor, input.patientId);
    const seen = new Set<string>();
    const chosen = input.items.map((item) => {
      if (seen.has(item.requestId)) throw new ConflictError("A medicine is listed twice");
      seen.add(item.requestId);
      const medicine = medicines.find((candidate) => candidate.id === item.requestId);
      if (!medicine) throw new NotFoundError("One of the medicines was not found for this patient");
      if (medicine.state !== "not-charged") throw new ConflictError(`${medicine.name} is already on a bill`);
      if (!medicine.price) throw new ConflictError(`${medicine.name} has no price set`);
      const dispense = medicine.dispense;
      if (!dispense) throw new ConflictError(`${medicine.name} is waiting for the pharmacy`);
      if (dispense.status !== "preparation" || !(dispense.quantity > 0)) throw new ConflictError(`${medicine.name} cannot be charged: the pharmacy has not fixed a quantity`);
      return { medicine, quantity: dispense.quantity };
    });
    await service.addMedicinesToBill(actor, input.patientId, chosen);
  };

/** Changes a charge's amount (a new price needs its reason), or back to the list price when the same amount is typed. */
export const setPriceUseCase =
  (service: BillingService) =>
  async (actor: Actor, input: SetPriceInput): Promise<void> => {
    const { charges } = await service.read(actor, input.patientId);
    const charge = charges.find((item) => item.id === input.chargeId);
    if (!charge) throw new NotFoundError("This charge was not found");
    if (charge.status !== "planned") throw new ConflictError("This charge is already on an invoice");
    const amount = Number(input.amount);
    if (!(amount > 0)) throw new ValidationError("The amount must be more than zero", { amount: ["validation.invalidType"] });
    if (amount === charge.listAmount) return service.setAmount(actor, charge, null);
    if (input.reason.length < 3) throw new ValidationError("Say why the price is changed", { reason: ["validation.required"] });
    return service.setAmount(actor, charge, { amount, reason: input.reason });
  };

/** Takes a charge off the bill that is being made. */
export const removeChargeUseCase =
  (service: BillingService) =>
  async (actor: Actor, input: RemoveChargeInput): Promise<void> => {
    const { charges } = await service.read(actor, input.patientId);
    const charge = charges.find((item) => item.id === input.chargeId);
    if (!charge) throw new NotFoundError("This charge was not found");
    if (charge.status !== "planned") throw new ConflictError("This charge is already on an invoice");
    await service.removeCharge(actor, charge);
  };

/** Issues one invoice for every charge of this desk (tests or medicines) on the bill being made. */
export const generateInvoiceUseCase =
  (service: BillingService) =>
  async (actor: Actor, input: GenerateInvoiceInput): Promise<void> => {
    const { charges } = await service.read(actor, input.patientId);
    const open = charges.filter((charge) => charge.status === "planned" && charge.kind === input.kind);
    if (open.length === 0) throw new ConflictError("There is nothing on the bill yet");
    await service.createInvoice(actor, input.patientId, open);
  };

const METHOD_TEXT = { cash: "Paid by cash", upi: "Paid by UPI", card: "Paid by card" } as const;

/** The patient paid: the invoice is `balanced`. */
export const markPaidUseCase =
  (service: BillingService) =>
  async (actor: Actor, input: MarkPaidInput): Promise<void> => {
    const { invoices } = await service.read(actor, input.patientId);
    const invoice = invoices.find((item) => item.id === input.invoiceId);
    if (!invoice) throw new NotFoundError("This invoice was not found");
    if (invoice.status !== "issued") throw new ConflictError("This invoice is not waiting for payment");
    await service.markPaid(actor, invoice, METHOD_TEXT[input.method]);
  };

export type GetPatientBilling = ReturnType<typeof getPatientBillingUseCase>;
export type AddToBill = ReturnType<typeof addToBillUseCase>;
export type AddMedicinesToBill = ReturnType<typeof addMedicinesToBillUseCase>;
export type SetPrice = ReturnType<typeof setPriceUseCase>;
export type RemoveCharge = ReturnType<typeof removeChargeUseCase>;
export type GenerateInvoice = ReturnType<typeof generateInvoiceUseCase>;
export type MarkPaid = ReturnType<typeof markPaidUseCase>;
