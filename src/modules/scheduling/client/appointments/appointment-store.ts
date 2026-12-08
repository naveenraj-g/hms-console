"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { Appointment } from "../../entities/booking/fhir";

/**
 * DEMO STORAGE: the appointments booked here (FHIR Appointment resources), kept in this browser tab only: they survive
 * a refresh and are gone when the tab closes. Nothing is sent to a server. Replace with server actions when booking
 * operations exist.
 *
 * The server renders with the empty starting state; the saved appointments appear once the page is in the browser.
 */
interface AppointmentState {
  booked: Appointment[];
  add: (appointment: Appointment) => void;
  /** Saves a changed appointment (same id): rescheduled, edited or cancelled. */
  replace: (appointment: Appointment) => void;
}

export const useAppointmentStore = create<AppointmentState>()(
  persist(
    (set) => ({
      booked: [],
      add: (appointment) => set((state) => ({ booked: [...state.booked, appointment] })),
      replace: (appointment) => set((state) => ({ booked: state.booked.map((item) => (item.id === appointment.id ? appointment : item)) })),
    }),
    { name: "hms-demo-appointments", storage: createJSONStorage(() => sessionStorage) },
  ),
);
