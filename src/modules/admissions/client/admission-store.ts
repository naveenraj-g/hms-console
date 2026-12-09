"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Encounter } from "../entities/fhir";

/**
 * DEMO STORAGE: the patients admitted here (FHIR Encounter resources), kept in this browser tab only. Nothing is sent
 * to a server. Replace with server actions when the admission operations exist.
 */
interface AdmissionState {
  admitted: Encounter[];
  add: (encounter: Encounter) => void;
}

export const useAdmissionStore = create<AdmissionState>()(
  persist(
    (set) => ({
      admitted: [],
      add: (encounter) => set((state) => ({ admitted: [...state.admitted, encounter] })),
    }),
    { name: "hms-demo-admissions", storage: createJSONStorage(() => sessionStorage) },
  ),
);
