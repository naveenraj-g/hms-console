import { z } from "zod";
import { encodeMessageKey } from "@/modules/shared/entities/validation/messages";
import { VITAL_CHOICES, VITAL_COMMENT, VITAL_FIELDS, type ChoiceName, type VitalName } from "@/modules/shared/entities/vitals";

// The vitals types live in `shared` (the doctor reads them too); the nurse's form schema stays here.
export { VITAL_CHOICES, VITAL_COMMENT, VITAL_FIELDS, bodyMassIndex, emptyVitals, latestReading } from "@/modules/shared/entities/vitals";
export type { ChoiceName, VitalName, VitalValues, Vitals, VitalsReading } from "@/modules/shared/entities/vitals";

function measure(field: (typeof VITAL_FIELDS)[number]) {
  return z
    .string()
    .trim()
    .max(12)
    .superRefine((value, context) => {
      if (value === "") return;
      const number = Number(value);
      if (!Number.isFinite(number)) context.addIssue({ code: "custom", message: "validation.invalidType" });
      else if (number < field.min) context.addIssue({ code: "custom", message: encodeMessageKey("validation.min", { min: field.min }) });
      else if (number > field.max) context.addIssue({ code: "custom", message: encodeMessageKey("validation.max", { max: field.max }) });
    });
}

function choice(options: readonly { value: string }[]) {
  return z.string().refine((value) => value === "" || options.some((option) => option.value === value), "validation.invalidType");
}

const choices = Object.fromEntries(VITAL_CHOICES.map((item) => [item.name, choice(item.options)])) as Record<ChoiceName, ReturnType<typeof choice>>;

const fields = Object.fromEntries(VITAL_FIELDS.map((field) => [field.name, measure(field)])) as Record<VitalName, ReturnType<typeof measure>>;

/**
 * The vitals form, shared by the browser and the server action. `readingId` is empty for a new reading. Both blood pressure
 * values come together. `takenAt` is a date and time with its offset (what the picker gives), or empty for "now".
 */
export const SaveVitalsSchema = z
  .object({
    appointmentId: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/),
    readingId: z.string().regex(/^[A-Za-z0-9\-.]{0,32}$/),
    takenAt: z.string().max(40).refine((value) => value === "" || !Number.isNaN(Date.parse(value)), "validation.invalidType"),
    [VITAL_COMMENT.name]: z.string().trim().max(VITAL_COMMENT.max),
    ...choices,
    ...fields,
  })
  .superRefine((value, context) => {
    // A new reading needs at least one measurement (changing one may clear them all, which withdraws it).
    if (value.readingId === "" && VITAL_FIELDS.every((field) => value[field.name] === "") && VITAL_CHOICES.every((item) => value[item.name] === "")) {
      context.addIssue({ code: "custom", path: [VITAL_FIELDS[0].name], message: "validation.required" });
    }
    for (const [here, other] of [["systolic", "diastolic"], ["diastolic", "systolic"]] as const) {
      if (value[other] !== "" && value[here] === "") context.addIssue({ code: "custom", path: [here], message: "validation.required" });
    }
    if (value.systolic !== "" && value.diastolic !== "" && Number(value.systolic) <= Number(value.diastolic)) {
      context.addIssue({ code: "custom", path: ["systolic"], message: "validation.invalidType" });
    }
  });
export type SaveVitalsInput = z.infer<typeof SaveVitalsSchema>;
