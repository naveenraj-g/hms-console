import type { TypedContainer } from "@evyweb/ioctopus";
import { addMedicinesToBillUseCase, addToBillUseCase, generateInvoiceUseCase, getPatientBillingUseCase, markPaidUseCase, removeChargeUseCase, setPriceUseCase } from "../../../application/billing";
import { BillingGraphqlService } from "../../../infrastructure/billing";
import type { BillingRegistry } from "../../types";

export function registerBillingModule(container: TypedContainer<BillingRegistry>) {
  container.bind("BillingService").toClass(BillingGraphqlService, ["GraphQLClient"]);
  container.bind("GetPatientBilling").toHigherOrderFunction(getPatientBillingUseCase, ["BillingService"]);
  container.bind("AddToBill").toHigherOrderFunction(addToBillUseCase, ["BillingService"]);
  container.bind("AddMedicinesToBill").toHigherOrderFunction(addMedicinesToBillUseCase, ["BillingService"]);
  container.bind("SetPrice").toHigherOrderFunction(setPriceUseCase, ["BillingService"]);
  container.bind("RemoveCharge").toHigherOrderFunction(removeChargeUseCase, ["BillingService"]);
  container.bind("GenerateInvoice").toHigherOrderFunction(generateInvoiceUseCase, ["BillingService"]);
  container.bind("MarkPaid").toHigherOrderFunction(markPaidUseCase, ["BillingService"]);
}
