"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Chart } from "../entities/chart";

/**
 * DEMO STORAGE: the charts the doctor has changed, kept in this browser tab only. A chart appears here, whole, from its
 * first change; until then the screens show the sample one. Replace with server actions when the operations exist.
 */
interface ChartState {
  charts: Record<string, Chart>;
  save: (encounterId: string, chart: Chart) => void;
}

export const useChartStore = create<ChartState>()(
  persist(
    (set) => ({
      charts: {},
      save: (encounterId, chart) => set((state) => ({ charts: { ...state.charts, [encounterId]: chart } })),
    }),
    { name: "hms-demo-charts", storage: createJSONStorage(() => sessionStorage) },
  ),
);
