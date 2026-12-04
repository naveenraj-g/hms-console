import "server-only";

import { getActor } from "@/modules/shared/server/auth/actor";
import type { EndpointOption } from "../../domain/endpoints.service";
import { administration } from "../../di/administration.container";

/** Entry point for the endpoint picker (search as you type). */
export async function searchEndpointOptionsController(text: string): Promise<EndpointOption[]> {
  return administration("SearchEndpoints")(await getActor(), text);
}

