"use client";

import { useEffect } from "react";
import { readSavedAccent } from "@/modules/shared/entities/theme/accents";

/**
 * Keeps <html data-accent> in place for the whole session.
 *
 * The attribute is set outside React (inline script + useAccent). When the language changes,
 * Next re-renders the root layout and the attribute can disappear, which used to drop every
 * accent-dependent colour. This puts the saved accent back whenever it is missing.
 */
export function AccentSync() {
  useEffect(() => {
    const root = document.documentElement;
    const restore = () => {
      if (!root.dataset.accent) root.dataset.accent = readSavedAccent();
    };

    restore();
    const observer = new MutationObserver(restore);
    observer.observe(root, { attributes: true, attributeFilter: ["data-accent"] });
    return () => observer.disconnect();
  }, []);

  return null;
}
