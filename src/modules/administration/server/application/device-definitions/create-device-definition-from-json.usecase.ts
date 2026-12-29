import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { DeviceDefinition } from "../../../entities/device-definition";
import type { DeviceDefinitionsService } from "../../domain/device-definitions.service";

/** Parses pasted FHIR JSON as a DeviceDefinition and creates it on the server. */
export const createDeviceDefinitionFromJsonUseCase =
  (service: DeviceDefinitionsService) =>
  (actor: Actor, json: string): Promise<DeviceDefinition> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "DeviceDefinition"));

export type CreateDeviceDefinitionFromJson = ReturnType<typeof createDeviceDefinitionFromJsonUseCase>;
