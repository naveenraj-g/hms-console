import type { TypedContainer } from "@evyweb/ioctopus";
import { getLastLifestyleUseCase, getLifestyleUseCase, saveLifestyleUseCase, viewEntryUseCase } from "../../../application/lifestyle";
import { LifestyleGraphqlService } from "../../../infrastructure/lifestyle";
import type { NurseRegistry } from "../../types";

export function registerLifestyleModule(container: TypedContainer<NurseRegistry>) {
  container.bind("LifestyleService").toClass(LifestyleGraphqlService, ["GraphQLClient"]);
  container.bind("GetLifestyle").toHigherOrderFunction(getLifestyleUseCase, ["LifestyleService"]);
  container.bind("GetLastLifestyle").toHigherOrderFunction(getLastLifestyleUseCase, ["LifestyleService"]);
  container.bind("SaveLifestyle").toHigherOrderFunction(saveLifestyleUseCase, ["LifestyleService"]);
  container.bind("ViewEntry").toHigherOrderFunction(viewEntryUseCase, ["LifestyleService"]);
}
