import type { Actor } from "@/modules/shared/entities/auth/actor";
import { parseFhirResourceJson } from "@/modules/shared/server/fhir/json-import";
import type { Coverage } from "../../../entities/coverage";
import type { CoveragesService } from "../../domain/coverages.service";

/**
 * Creates a Coverage from a pasted FHIR R4 resource (see `parseFhirResourceJson` for what is checked and dropped
 * first). The FHIR server validates the rest.
 */
export const createCoverageFromJsonUseCase =
  (service: CoveragesService) =>
  (actor: Actor, json: string): Promise<Coverage> =>
    service.createFromFhir(actor, parseFhirResourceJson(json, "Coverage"));

export type CreateCoverageFromJson = ReturnType<typeof createCoverageFromJsonUseCase>;
