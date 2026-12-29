import type { TypedContainer } from "@evyweb/ioctopus";
import {
  createDeviceDefinitionFromJsonUseCase,
  createDeviceDefinitionUseCase,
  deleteDeviceDefinitionUseCase,
  getDeviceDefinitionUseCase,
  listDeviceDefinitionsUseCase,
  searchDeviceDefinitionOptionsUseCase,
  updateDeviceDefinitionUseCase,
  viewDeviceDefinitionUseCase,
} from "../../../application/device-definitions";
import { DeviceDefinitionsGraphqlService } from "../../../infrastructure/device-definitions";
import type { AdministrationRegistry } from "../../types";

/** Device definitions: the service (built on the gateway client), then each use case. */
export function registerDeviceDefinitionsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("DeviceDefinitionsService").toClass(DeviceDefinitionsGraphqlService, ["GraphQLClient"]);
  container
    .bind("SearchDeviceDefinitionOptions")
    .toHigherOrderFunction(searchDeviceDefinitionOptionsUseCase, ["DeviceDefinitionsService"]);
  container.bind("ListDeviceDefinitions").toHigherOrderFunction(listDeviceDefinitionsUseCase, ["DeviceDefinitionsService"]);
  container.bind("GetDeviceDefinition").toHigherOrderFunction(getDeviceDefinitionUseCase, ["DeviceDefinitionsService"]);
  container.bind("ViewDeviceDefinition").toHigherOrderFunction(viewDeviceDefinitionUseCase, ["DeviceDefinitionsService"]);
  container
    .bind("CreateDeviceDefinition")
    .toHigherOrderFunction(createDeviceDefinitionUseCase, ["DeviceDefinitionsService"]);
  container
    .bind("CreateDeviceDefinitionFromJson")
    .toHigherOrderFunction(createDeviceDefinitionFromJsonUseCase, ["DeviceDefinitionsService"]);
  container
    .bind("UpdateDeviceDefinition")
    .toHigherOrderFunction(updateDeviceDefinitionUseCase, ["DeviceDefinitionsService"]);
  container
    .bind("DeleteDeviceDefinition")
    .toHigherOrderFunction(deleteDeviceDefinitionUseCase, ["DeviceDefinitionsService"]);
}
