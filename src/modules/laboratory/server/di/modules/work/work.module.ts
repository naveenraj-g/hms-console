import type { TypedContainer } from "@evyweb/ioctopus";
import { getWorkUseCase, recordSampleUseCase, recordScanUseCase, releaseReportUseCase, saveResultsUseCase, viewReportUseCase } from "../../../application/work";
import { LabWorkGraphqlService } from "../../../infrastructure/work";
import type { LaboratoryRegistry } from "../../types";

export function registerWorkModule(container: TypedContainer<LaboratoryRegistry>) {
  container.bind("LabWorkService").toClass(LabWorkGraphqlService, ["GraphQLClient"]);
  container.bind("GetWork").toHigherOrderFunction(getWorkUseCase, ["LabWorkService"]);
  container.bind("RecordSample").toHigherOrderFunction(recordSampleUseCase, ["LabWorkService"]);
  container.bind("RecordScan").toHigherOrderFunction(recordScanUseCase, ["LabWorkService"]);
  container.bind("SaveResults").toHigherOrderFunction(saveResultsUseCase, ["LabWorkService"]);
  container.bind("ReleaseReport").toHigherOrderFunction(releaseReportUseCase, ["LabWorkService"]);
  container.bind("ViewReport").toHigherOrderFunction(viewReportUseCase, ["LabWorkService"]);
}
