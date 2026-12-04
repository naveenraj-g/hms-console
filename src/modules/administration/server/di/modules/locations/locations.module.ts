import type { TypedContainer } from "@evyweb/ioctopus";
import {
  listLocationsUseCase,
  getLocationUseCase,
  createLocationUseCase,
  createLocationFromJsonUseCase,
  updateLocationUseCase,
  deleteLocationUseCase,
  viewLocationUseCase,
  searchLocationOptionsUseCase,
  listLocationChildrenUseCase,
  getLocationDependenciesUseCase,
  getLocationContextUseCase,
} from "../../../application/locations";
import { LocationsGraphqlService } from "../../../infrastructure/locations";
import type { AdministrationRegistry } from "../../types";

/** Locations: the service (built on the gateway client), then each use case with the service it needs. */
export function registerLocationsModule(container: TypedContainer<AdministrationRegistry>) {
  container.bind("LocationsService").toClass(LocationsGraphqlService, ["GraphQLClient"]);
  container.bind("ListLocations").toHigherOrderFunction(listLocationsUseCase, ["LocationsService"]);
  container.bind("GetLocation").toHigherOrderFunction(getLocationUseCase, ["LocationsService"]);
  container.bind("CreateLocation").toHigherOrderFunction(createLocationUseCase, ["LocationsService"]);
  container.bind("CreateLocationFromJson").toHigherOrderFunction(createLocationFromJsonUseCase, ["LocationsService"]);
  container.bind("UpdateLocation").toHigherOrderFunction(updateLocationUseCase, ["LocationsService"]);
  container.bind("DeleteLocation").toHigherOrderFunction(deleteLocationUseCase, ["LocationsService"]);
  container.bind("SearchLocationOptions").toHigherOrderFunction(searchLocationOptionsUseCase, ["LocationsService"]);
  container.bind("GetLocationDependencies").toHigherOrderFunction(getLocationDependenciesUseCase, ["LocationsService"]);
  container.bind("ListLocationChildren").toHigherOrderFunction(listLocationChildrenUseCase, ["LocationsService"]);
  container.bind("GetLocationContext").toHigherOrderFunction(getLocationContextUseCase, ["LocationsService"]);
  container.bind("ViewLocation").toHigherOrderFunction(viewLocationUseCase, ["LocationsService"]);
}
