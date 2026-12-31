import type { TypedContainer } from "@evyweb/ioctopus";
import { getMarUseCase, recordDoseUseCase, withdrawDoseUseCase } from "../../../application/mar";
import { MarGraphqlService } from "../../../infrastructure/mar";
import type { NurseRegistry } from "../../types";

export function registerMarModule(container: TypedContainer<NurseRegistry>) {
  container.bind("MarService").toClass(MarGraphqlService, ["GraphQLClient"]);
  container.bind("GetMar").toHigherOrderFunction(getMarUseCase, ["MarService"]);
  container.bind("RecordDose").toHigherOrderFunction(recordDoseUseCase, ["MarService"]);
  container.bind("WithdrawDose").toHigherOrderFunction(withdrawDoseUseCase, ["MarService"]);
}
