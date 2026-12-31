import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ValidationError } from "@/modules/shared/server/errors";
import { CHART_DAY, currentChartDay, type SaveRoundInput, type StayChart, type StayHeader, type WardStay } from "../../../entities/stay-chart";
import type { StayChartService } from "../../domain/stay-chart.service";

export const listWardUseCase =
  (service: StayChartService) =>
  (actor: Actor): Promise<WardStay[]> =>
    service.ward(actor);

export const getStayUseCase =
  (service: StayChartService) =>
  (actor: Actor, stayId: string): Promise<StayHeader | null> =>
    service.header(actor, stayId);

/** The rounds of one chart day; a missing or bad `day` means the one the clinic is in now. */
export const getStayChartUseCase =
  (service: StayChartService) =>
  (actor: Actor, stayId: string, day: string | undefined): Promise<StayChart> =>
    service.chart(actor, stayId, day && CHART_DAY.test(day) ? day : currentChartDay());

/** One round with its FHIR Observations (the quick view). */
export const viewRoundUseCase =
  (service: StayChartService) =>
  (actor: Actor, stayId: string, roundId: string, day: string | undefined) =>
    service.view(actor, stayId, roundId, day && CHART_DAY.test(day) ? day : currentChartDay());

/** Adds a round or changes one. The time is the nurse's own, never in the future (a few minutes of clock difference are allowed). */
export const saveRoundUseCase =
  (service: StayChartService) =>
  (actor: Actor, input: SaveRoundInput): Promise<void> => {
    const takenAt = input.takenAt === "" ? null : new Date(input.takenAt).toISOString();
    if (takenAt && Date.parse(takenAt) > Date.now() + 5 * 60_000) throw new ValidationError("The time taken cannot be in the future", { takenAt: ["validation.invalidType"] });
    return service.save(actor, input, takenAt);
  };

export type ListWard = ReturnType<typeof listWardUseCase>;
export type GetStay = ReturnType<typeof getStayUseCase>;
export type GetStayChart = ReturnType<typeof getStayChartUseCase>;
export type ViewRound = ReturnType<typeof viewRoundUseCase>;
export type SaveRound = ReturnType<typeof saveRoundUseCase>;
