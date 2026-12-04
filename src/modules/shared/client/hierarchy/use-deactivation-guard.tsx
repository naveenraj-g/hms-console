"use client";

import { useState, type ReactNode } from "react";
import type { DependencyReport } from "@/modules/shared/entities/hierarchy";
import { DependencyDialog, fetchDependencies, type DependencyGuard } from "./dependency-dialog";

/**
 * For an edit form: before a record is saved as switched off, ask what still depends on it. If anything does, show the
 * list (`dialog`) and do not save; otherwise go on. `run(turningOff, proceed)` is called from the submit handler. A
 * failed check does not stop the save, because the server checks again and refuses an unsafe change itself.
 */
export function useDeactivationGuard(guard: DependencyGuard): { run: (turningOff: boolean, proceed: () => void) => Promise<void>; checking: boolean; dialog: ReactNode } {
  const [report, setReport] = useState<DependencyReport | null>(null);
  const [checking, setChecking] = useState(false);

  async function run(turningOff: boolean, proceed: () => void) {
    if (!turningOff) return proceed();
    setChecking(true);
    try {
      const result = await fetchDependencies(guard.endpoint, "deactivate");
      if (result.groups.length > 0) {
        setReport(result);
        return;
      }
    } catch {
      // The server checks again when saving.
    } finally {
      setChecking(false);
    }
    proceed();
  }

  return { run, checking, dialog: <DependencyDialog open={report !== null} onOpenChange={(open) => !open && setReport(null)} guard={guard} report={report} /> };
}
