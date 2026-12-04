"use client";

import { useSyncExternalStore } from "react";

/**
 * False on the server and during hydration, true afterwards in the browser. For values that depend on the
 * browser (its time zone, for example): draw something safe first, then the real value once mounted, so the
 * server's HTML and the first browser render agree.
 */
export function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
