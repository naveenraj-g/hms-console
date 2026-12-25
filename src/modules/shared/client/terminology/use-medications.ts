"use client";

import { useQuery } from "@tanstack/react-query";
import type { ActionError } from "@/modules/shared/entities/errors";
import type { MedicationPage } from "@/modules/shared/entities/terminology/medications";
import { terminologyKeys } from "../query/keys";

async function fetchAll(signal: AbortSignal): Promise<MedicationPage> {
  const response = await fetch("/api/terminology/medications?limit=100", { signal });
  if (!response.ok) throw (await response.json().catch(() => ({ code: "NETWORK" }))) as ActionError;
  return response.json();
}

/**
 * The clinic's medicines, all at once (up to 100; the list is a few dozen to a few hundred). The picker filters them on
 * screen with `matchesMedication`, so typing needs no request. Read only when `enabled` (the list is opened).
 */
export function useMedications(enabled = true) {
  return useQuery({
    queryKey: terminologyKeys.medications(),
    queryFn: ({ signal }) => fetchAll(signal),
    enabled,
    staleTime: 5 * 60_000,
  });
}
