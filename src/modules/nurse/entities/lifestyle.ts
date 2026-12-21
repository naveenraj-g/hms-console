import { z } from "zod";
import { encodeMessageKey } from "@/modules/shared/entities/validation/messages";
import { LIFESTYLE_CHOICES, LIFESTYLE_COMMENT, LIFESTYLE_NUMBERS, type LifestyleChoiceName, type LifestyleNumberName } from "@/modules/shared/entities/lifestyle";

// The lifestyle types live in `shared` (the doctor reads them too); the nurse's form schema stays here.
export { LIFESTYLE_CHOICES, LIFESTYLE_COMMENT, LIFESTYLE_NUMBERS, emptyLifestyle } from "@/modules/shared/entities/lifestyle";
export type { Lifestyle, LifestyleChoiceName, LifestyleEntry, LifestyleNumberName, LifestyleValues } from "@/modules/shared/entities/lifestyle";

function amount(field: (typeof LIFESTYLE_NUMBERS)[number]) {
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

const numbers = Object.fromEntries(LIFESTYLE_NUMBERS.map((field) => [field.name, amount(field)])) as Record<LifestyleNumberName, ReturnType<typeof amount>>;
const choices = Object.fromEntries(LIFESTYLE_CHOICES.map((item) => [item.name, choice(item.options)])) as Record<LifestyleChoiceName, ReturnType<typeof choice>>;

/**
 * The lifestyle form, shared by the browser and the server action. `entryId` is empty for a new entry. `takenAt` is a date
 * and time with its offset (what the picker gives), or empty for "now".
 */
export const SaveLifestyleSchema = z
  .object({
    appointmentId: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/),
    entryId: z.string().regex(/^[A-Za-z0-9\-.]{0,32}$/),
    takenAt: z.string().max(40).refine((value) => value === "" || !Number.isNaN(Date.parse(value)), "validation.invalidType"),
    [LIFESTYLE_COMMENT.name]: z.string().trim().max(LIFESTYLE_COMMENT.max),
    ...choices,
    ...numbers,
  })
  .superRefine((value, context) => {
    // A new entry needs at least one habit (changing one may clear them all, which withdraws it).
    if (value.entryId === "" && LIFESTYLE_NUMBERS.every((field) => value[field.name] === "") && LIFESTYLE_CHOICES.every((item) => value[item.name] === "")) {
      context.addIssue({ code: "custom", path: [LIFESTYLE_CHOICES[0].name], message: "validation.required" });
    }
  });
export type SaveLifestyleInput = z.infer<typeof SaveLifestyleSchema>;
