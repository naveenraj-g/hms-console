import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { MarChart } from "@/modules/shared/entities/mar";
import { CHART_DAY, currentChartDay, type StayChart } from "@/modules/shared/entities/stay-chart";
import type { StayNursingService } from "../../domain/nursing.service";

/** A missing or bad `day` means the chart day the clinic is in now. */
const dayOf = (day: string | undefined) => (day && CHART_DAY.test(day) ? day : currentChartDay());

export const getStayNursingUseCase =
  (service: StayNursingService) =>
  (actor: Actor, stayId: string, day: string | undefined): Promise<StayChart> =>
    service.chart(actor, stayId, dayOf(day));

export const viewStayRoundUseCase =
  (service: StayNursingService) =>
  (actor: Actor, stayId: string, roundId: string, day: string | undefined) =>
    service.view(actor, stayId, roundId, dayOf(day));

export const getStayMedicinesUseCase =
  (service: StayNursingService) =>
  (actor: Actor, stayId: string, day: string | undefined): Promise<MarChart> =>
    service.medicines(actor, stayId, dayOf(day));

export type GetStayNursing = ReturnType<typeof getStayNursingUseCase>;
export type ViewStayRound = ReturnType<typeof viewStayRoundUseCase>;
export type GetStayMedicines = ReturnType<typeof getStayMedicinesUseCase>;
