import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ValidationError } from "@/modules/shared/server/errors";
import { CHART_DAY, currentChartDay } from "../../../entities/stay-chart";
import type { MarChart, RecordDoseInput, WithdrawDoseInput } from "../../../entities/mar";
import type { MarService } from "../../domain/mar.service";

/** The medication chart of one chart day; a missing or bad `day` means the one the clinic is in now. */
export const getMarUseCase =
  (service: MarService) =>
  (actor: Actor, stayId: string, day: string | undefined): Promise<MarChart> =>
    service.chart(actor, stayId, day && CHART_DAY.test(day) ? day : currentChartDay());

/** Records a dose. The time is the nurse's own, never in the future (a few minutes of clock difference are allowed). */
export const recordDoseUseCase =
  (service: MarService) =>
  (actor: Actor, input: RecordDoseInput): Promise<void> => {
    const givenAt = input.givenAt === "" ? null : new Date(input.givenAt).toISOString();
    if (givenAt && Date.parse(givenAt) > Date.now() + 5 * 60_000) throw new ValidationError("The time cannot be in the future", { givenAt: ["validation.invalidType"] });
    return service.record(actor, input, givenAt);
  };

export const withdrawDoseUseCase =
  (service: MarService) =>
  (actor: Actor, input: WithdrawDoseInput): Promise<void> =>
    service.withdraw(actor, input);

export type GetMar = ReturnType<typeof getMarUseCase>;
export type RecordDose = ReturnType<typeof recordDoseUseCase>;
export type WithdrawDose = ReturnType<typeof withdrawDoseUseCase>;
