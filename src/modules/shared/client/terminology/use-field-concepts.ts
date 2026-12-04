"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import type { ActionError } from "@/modules/shared/entities/errors";
import type { TerminologyPage } from "@/modules/shared/entities/terminology";
import { terminologyKeys } from "../query/keys";

const PAGE_SIZE = 30;

async function fetchPage(resource: string, field: string, q: string, offset: number, signal: AbortSignal): Promise<TerminologyPage> {
  const params = new URLSearchParams({ resource, field, q, offset: String(offset), limit: String(PAGE_SIZE) });
  const response = await fetch(`/api/terminology/field?${params}`, { signal });
  if (!response.ok) throw (await response.json().catch(() => ({ code: "NETWORK" }))) as ActionError;
  return response.json();
}

/**
 * The codes allowed for `resource.field`, searched on the server and loaded a page at a time. Every query
 * (the first page too) goes to the server, so a large value set is searched in full, never just the first page.
 */
export function useFieldConcepts(resource: string, field: string, q: string, enabled = true) {
  return useInfiniteQuery({
    queryKey: terminologyKeys.field(resource, field, q),
    queryFn: ({ pageParam, signal }) => fetchPage(resource, field, q, pageParam, signal),
    initialPageParam: 0,
    getNextPageParam: (last, pages) => {
      const loaded = pages.reduce((sum, page) => sum + page.concepts.length, 0);
      return loaded < last.total ? loaded : undefined;
    },
    enabled,
  });
}
