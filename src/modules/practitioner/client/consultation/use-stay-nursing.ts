"use client";

import { useQuery } from "@tanstack/react-query";
import { practitionerKeys } from "@/modules/shared/client/query/keys";
import type { ActionError } from "@/modules/shared/entities";
import type { MarChart } from "@/modules/shared/entities/mar";
import type { StayChart } from "@/modules/shared/entities/stay-chart";

async function get<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw (await response.json().catch(() => ({ code: "NETWORK" }))) as ActionError;
  return response.json();
}

/**
 * The rounds the nurses wrote for a stay on one chart day (read only). Pass `stayId` null for an outpatient visit: nothing is read.
 * A nurse may write at any time, so the answer is read again when the window is shown after half a minute.
 */
export function useStayNursing(stayId: string | null, day: string) {
  return useQuery<StayChart, ActionError>({
    queryKey: practitionerKeys.stayNursing(stayId ?? "", day),
    queryFn: ({ signal }) => get<StayChart>(`/api/practitioner/stays/${encodeURIComponent(stayId ?? "")}/nursing?day=${encodeURIComponent(day)}`, signal),
    enabled: stayId !== null,
    staleTime: 30_000,
  });
}

/** The stay's medicines on one chart day: the doses due and given, what the pharmacy did, the last dose given of each. */
export function useStayMedicines(stayId: string | null, day: string) {
  return useQuery<MarChart, ActionError>({
    queryKey: practitionerKeys.stayMedicines(stayId ?? "", day),
    queryFn: ({ signal }) => get<MarChart>(`/api/practitioner/stays/${encodeURIComponent(stayId ?? "")}/medicines?day=${encodeURIComponent(day)}`, signal),
    enabled: stayId !== null,
    staleTime: 30_000,
  });
}
