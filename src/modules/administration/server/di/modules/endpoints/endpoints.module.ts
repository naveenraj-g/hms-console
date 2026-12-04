import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listEndpointsUseCase,
  getEndpointUseCase,
  createEndpointUseCase,
  createEndpointFromJsonUseCase,
  updateEndpointUseCase,
  deleteEndpointUseCase,
  searchEndpointOptionsUseCase,
} from "../../../application/endpoints";
import { EndpointsGraphqlService } from "../../../infrastructure/endpoints";
import type { AdministrationRegistry } from "../../types";

/** Endpoints: the service (built on the gateway client), then each use case with the service it needs. */
export function registerEndpointsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("EndpointsService").toClass(EndpointsGraphqlService, ["GraphQLClient"]);
  container.bind("ListEndpoints").toHigherOrderFunction(listEndpointsUseCase, ["EndpointsService"]);
  container.bind("GetEndpoint").toHigherOrderFunction(getEndpointUseCase, ["EndpointsService"]);
  container.bind("CreateEndpoint").toHigherOrderFunction(createEndpointUseCase, ["EndpointsService"]);
  container.bind("CreateEndpointFromJson").toHigherOrderFunction(createEndpointFromJsonUseCase, ["EndpointsService"]);
  container.bind("UpdateEndpoint").toHigherOrderFunction(updateEndpointUseCase, ["EndpointsService"]);
  container.bind("DeleteEndpoint").toHigherOrderFunction(deleteEndpointUseCase, ["EndpointsService"]);
  container.bind("SearchEndpointOptions").toHigherOrderFunction(searchEndpointOptionsUseCase, ["EndpointsService"]);
}
