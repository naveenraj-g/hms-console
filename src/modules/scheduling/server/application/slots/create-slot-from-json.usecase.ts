import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { Slot } from "../../../entities/slot";
import type { SlotsService } from "../../domain/slots.service";

/**
 * Creates a Slot from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked and dropped
 * first). The FHIR server validates the rest.
 */
export const createSlotFromJsonUseCase =
  (service: SlotsService) =>
  (actor: Actor, json: string): Promise<Slot> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "Slot"));

export type CreateSlotFromJson = ReturnType<typeof createSlotFromJsonUseCase>;
