"use client";

import { useQuery } from "@tanstack/react-query";
import type { ActionError } from "@/modules/shared/entities/errors";
import type { OrderablePage } from "@/modules/shared/entities/terminology/orderable-services";
import { terminologyKeys } from "../query/keys";

async function fetchAll(signal: AbortSignal): Promise<OrderablePage> {
  const response = await fetch("/api/terminology/orderable?limit=100", { signal });
  if (!response.ok) throw (await response.json().catch(() => ({ code: "NETWORK" }))) as ActionError;
  return response.json();
}

/**
 * The clinic's orderable tests and scans, all at once (a few dozen). The picker and the browse dialog filter them
 * on screen with `matchesOrderable`, so typing needs no request. Read only when `enabled` (the list is opened).
 */
export function useOrderableServices(enabled = true) {
  return useQuery({
    queryKey: terminologyKeys.orderable(),
    queryFn: ({ signal }) => fetchAll(signal),
    enabled,
    staleTime: 5 * 60_000,
  });
}
