"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { LabOrder, ReleasedReport, Work } from "../../entities/diagnostics/order";

/**
 * DEMO STORAGE shared by the doctor and the laboratory, in this browser tab only: the orders doctors placed, what the
 * laboratory did on each, and the released reports. Replace with server actions and gateway reads when they exist.
 */
interface DiagnosticsState {
  placed: Record<string, LabOrder>;
  cancelled: Record<string, true>;
  work: Record<string, Work>;
  released: ReleasedReport[];
  /** Who works at the laboratory in this tab, offered as the name on samples, scans and reports. */
  operator: string;
  setOperator: (name: string) => void;
  place: (order: LabOrder) => void;
  cancel: (orderId: string) => void;
  record: (changes: Record<string, Work>) => void;
  release: (report: ReleasedReport) => void;
}

export const useDiagnosticsStore = create<DiagnosticsState>()(
  persist(
    (set) => ({
      placed: {},
      cancelled: {},
      work: {},
      released: [],
      operator: "",
      setOperator: (name) => set({ operator: name }),
      place: (order) =>
        set((state) => ({
          placed: { ...state.placed, [order.request.id]: order },
        })),
      cancel: (orderId) =>
        set((state) => ({
          cancelled: { ...state.cancelled, [orderId]: true },
        })),
      record: (changes) => set((state) => ({ work: { ...state.work, ...changes } })),
      release: (report) => set((state) => ({ released: [...state.released, report] })),
    }),
    {
      name: "hms-demo-diagnostics",
      storage: createJSONStorage(() => sessionStorage),
    },
  ),
);
