"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  ACCENT_STORAGE_KEY,
  DEFAULT_ACCENT,
  isAccentId,
  type AccentId,
} from "@/modules/shared/entities/theme/accents";

/**
 * The accent lives on <html data-accent="…"> (set before first paint by the inline script
 * in the locale layout). This hook reads and writes that attribute, so there is no
 * provider and no hydration mismatch: the server snapshot is the default accent.
 */
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);

  // Keep other tabs in sync.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== ACCENT_STORAGE_KEY) return;
    document.documentElement.dataset.accent = isAccentId(event.newValue) ? event.newValue : DEFAULT_ACCENT;
    callback();
  };
  window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): AccentId {
  const value = document.documentElement.dataset.accent;
  return isAccentId(value) ? value : DEFAULT_ACCENT;
}

function getServerSnapshot(): AccentId {
  return DEFAULT_ACCENT;
}

export function useAccent() {
  const accent = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setAccent = useCallback((next: AccentId) => {
    document.documentElement.dataset.accent = next;
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, next);
    } catch {
      // Private mode / storage disabled: the accent still applies for this page view.
    }
    listeners.forEach((listener) => listener());
  }, []);

  return { accent, setAccent };
}
