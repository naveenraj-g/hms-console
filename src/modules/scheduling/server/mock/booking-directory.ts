import "server-only";

import { addMinutes, buildAppointment, clinicDate, clinicInstant, type Doctor } from "../../entities/booking/directory";
import type { Appointment, DayOfWeek, Slot } from "../../entities/booking/fhir";
import { LOCATIONS, PRACTITIONERS, PRACTITIONER_ROLES, SLOT_MINUTES, schedules } from "./sample-data";

/** How far ahead appointments can be booked. */
const DAYS_AHEAD = 14;
const WEEK: DayOfWeek[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** A small stable number from text: the same slot is "taken" on every visit. */
const hash = (text: string) => [...text].reduce((value, char) => Math.imul(value ^ char.charCodeAt(0), 16777619) >>> 0, 2166136261);

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const timeOf = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

const dayAfter = (today: string, days: number) => new Date(Date.parse(`${today}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

function slotsOf(roleIndex: number, scheduleId: string, dates: string[], now: number): Slot[] {
  const role = PRACTITIONER_ROLES[roleIndex];
  const length = SLOT_MINUTES[scheduleId];
  return dates.flatMap((date) => {
    const day = WEEK[new Date(`${date}T00:00:00Z`).getUTCDay()];
    return role.availableTime
      .filter((hours) => hours.daysOfWeek.includes(day))
      .flatMap((hours) => {
        const slots: Slot[] = [];
        for (let at = minutesOf(hours.availableStartTime); at + length <= minutesOf(hours.availableEndTime); at += length) {
          const time = timeOf(at);
          const start = clinicInstant(date, time);
          if (Date.parse(start) <= now) continue;
          const id = `${role.id.replace("demo-role-", "demo-slot-")}-${date.replaceAll("-", "")}-${time.replace(":", "")}`;
          slots.push({ resourceType: "Slot", id, schedule: { reference: `Schedule/${scheduleId}` }, status: hash(id) % 10 < 4 ? "busy" : "free", start, end: addMinutes(start, length) });
        }
        return slots;
      });
  });
}

export interface BookingDirectory {
  /** The clinic's date today, and the dates that can be booked. */
  today: string;
  dates: string[];
  doctors: Doctor[];
}

/** The doctors and their times for the next two weeks. Call at request time (it reads the clock). */
export function getBookingDirectory(now = Date.now()): BookingDirectory {
  const today = clinicDate(now);
  const dates = Array.from({ length: DAYS_AHEAD }, (_, index) => dayAfter(today, index));
  const all = schedules(dates[0], dates[dates.length - 1]);

  const doctors = PRACTITIONER_ROLES.map((role, index): Doctor => {
    const practitioner = PRACTITIONERS[index];
    const schedule = all[index];
    const location = LOCATIONS.find((item) => `Location/${item.id}` === role.location[0].reference)!;
    return {
      id: role.id,
      practitionerId: practitioner.id,
      name: practitioner.name[0].text,
      qualification: practitioner.qualification[0].code.text ?? "",
      gender: practitioner.gender,
      languages: practitioner.communication.map((item) => item.text ?? ""),
      specialty: role.specialty[0],
      specialtyName: role.specialty[0].text ?? "",
      category: schedule.serviceCategory[0].text ?? "",
      locationId: location.id,
      location: location.name,
      practisingSince: Number(practitioner.qualification[0].period.start),
      slotMinutes: SLOT_MINUTES[schedule.id],
      slots: slotsOf(index, schedule.id, dates, now).map((slot) => ({ id: slot.id, date: slot.start.slice(0, 10), time: slot.start.slice(11, 16), free: slot.status === "free" })),
    };
  });

  return { today, dates, doctors };
}

/** Two past visits per patient, so a patient's page has a history to show. Invented, like everything here. */
export function getSampleAppointments(patient: { id: string; name: string }, now = Date.now()): Appointment[] {
  const { doctors } = getBookingDirectory(now);
  const today = clinicDate(now);
  const seed = hash(patient.id);
  return [
    { daysAgo: 21, time: "10:00", visitType: "ROUTINE" as const, reason: "Stomach pain after meals" },
    { daysAgo: 96, time: "11:30", visitType: "CHECKUP" as const, reason: "Routine health check" },
  ].map((visit, index) => {
    const date = dayAfter(today, -visit.daysAgo);
    const doctor = doctors[(seed + index * 3) % doctors.length];
    return buildAppointment({
      id: `demo-past-${patient.id}-${index}`,
      patient,
      doctor,
      slot: { id: `demo-past-slot-${index}`, date, time: visit.time, free: false },
      visitType: visit.visitType,
      reason: visit.reason,
      created: clinicInstant(date, "09:00"),
      status: "fulfilled",
    });
  });
}
