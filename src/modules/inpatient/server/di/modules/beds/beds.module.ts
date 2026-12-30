import type { TypedContainer } from "@evyweb/ioctopus";
import { listBedsUseCase, setBedStatusUseCase } from "../../../application/beds";
import { BedsGraphqlService } from "../../../infrastructure/beds";
import type { InpatientRegistry } from "../../types";

export function registerBedsModule(container: TypedContainer<InpatientRegistry>) {
  container.bind("BedsService").toClass(BedsGraphqlService, ["GraphQLClient"]);
  container.bind("ListBeds").toHigherOrderFunction(listBedsUseCase, ["BedsService"]);
  container.bind("SetBedStatus").toHigherOrderFunction(setBedStatusUseCase, ["BedsService"]);
}
