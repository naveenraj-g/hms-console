import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listCoveragesUseCase,
  getCoverageUseCase,
  createCoverageUseCase,
  createCoverageFromJsonUseCase,
  updateCoverageUseCase,
  deleteCoverageUseCase,
} from "../../../application/coverages";
import { CoveragesGraphqlService } from "../../../infrastructure/coverages";
import type { PatientsRegistry } from "../../types";

/** Coverages: the service (built on the gateway client), then each use case with the service it needs. */
export function registerCoveragesModule(container: TypedContainer<PatientsRegistry>) {
  container.bind("CoveragesService").toClass(CoveragesGraphqlService, ["GraphQLClient"]);
  container.bind("ListCoverages").toHigherOrderFunction(listCoveragesUseCase, ["CoveragesService"]);
  container.bind("GetCoverage").toHigherOrderFunction(getCoverageUseCase, ["CoveragesService"]);
  container.bind("CreateCoverage").toHigherOrderFunction(createCoverageUseCase, ["CoveragesService"]);
  container.bind("CreateCoverageFromJson").toHigherOrderFunction(createCoverageFromJsonUseCase, ["CoveragesService"]);
  container.bind("UpdateCoverage").toHigherOrderFunction(updateCoverageUseCase, ["CoveragesService"]);
  container.bind("DeleteCoverage").toHigherOrderFunction(deleteCoverageUseCase, ["CoveragesService"]);
}
