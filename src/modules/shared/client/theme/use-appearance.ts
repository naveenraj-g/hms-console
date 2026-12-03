"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { DEFAULT_ACCENT, DEFAULT_MODE } from "@/modules/shared/entities/theme/accents";
import { useAccent } from "./use-accent";

export type Mode = "light" | "dark" | "system";

const noopSubscribe = () => () => {};

/** false on the server and during hydration, true afterwards. */
function useMounted() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/**
 * Mode (light/dark/system) + accent colour, with one reset.
 *
 * `mode` is undefined until the component has mounted: the server cannot know the saved
 * mode (it lives in localStorage), so rendering it earlier causes a hydration mismatch
 * and React keeps the server's value. Controls should show "nothing selected" until then.
 */
export function useAppearance() {
  const { theme, setTheme } = useTheme();
  const { accent, setAccent } = useAccent();
  const mounted = useMounted();

  return {
    mode: mounted ? ((theme ?? DEFAULT_MODE) as Mode) : undefined,
    setMode: (mode: Mode) => setTheme(mode),
    accent,
    setAccent,
    reset: () => {
      setTheme(DEFAULT_MODE);
      setAccent(DEFAULT_ACCENT);
    },
  };
}
