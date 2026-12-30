import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { SetBedStatusInput } from "@/modules/shared/entities/admission";
import type { BedRow } from "../../../entities/beds";
import type { BedsService } from "../../domain/beds.service";

export const listBedsUseCase =
  (service: BedsService) =>
  (actor: Actor): Promise<BedRow[]> =>
    service.list(actor);

export const setBedStatusUseCase =
  (service: BedsService) =>
  (actor: Actor, input: SetBedStatusInput): Promise<void> =>
    service.setStatus(actor, input.placeId, input.status);

export type ListBeds = ReturnType<typeof listBedsUseCase>;
export type SetBedStatus = ReturnType<typeof setBedStatusUseCase>;
