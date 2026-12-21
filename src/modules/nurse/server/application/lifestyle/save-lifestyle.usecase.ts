import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ValidationError } from "@/modules/shared/server/errors";
import type { SaveLifestyleInput } from "../../../entities/lifestyle";
import { LIFESTYLE_CHOICES, LIFESTYLE_NUMBERS, emptyLifestyle } from "../../../entities/lifestyle";
import type { LifestyleService } from "../../domain/lifestyle.service";

/** Adds an entry (no `entryId`) or changes one. */
export const saveLifestyleUseCase =
  (service: LifestyleService) =>
  (actor: Actor, input: SaveLifestyleInput): Promise<void> => {
    const values = emptyLifestyle();
    for (const field of LIFESTYLE_NUMBERS) values[field.name] = input[field.name].trim();
    for (const choice of LIFESTYLE_CHOICES) values[choice.name] = input[choice.name];
    values.comment = input.comment.trim();

    // The time the entry was taken: the nurse's own, never in the future (a few minutes of clock difference are allowed).
    const takenAt = input.takenAt === "" ? null : new Date(input.takenAt).toISOString();
    if (takenAt && Date.parse(takenAt) > Date.now() + 5 * 60_000) throw new ValidationError("The time taken cannot be in the future", { takenAt: ["validation.invalidType"] });

    return input.entryId === "" ? service.add(actor, input.appointmentId, values, takenAt) : service.edit(actor, input.appointmentId, input.entryId, values, takenAt);
  };

export type SaveLifestyle = ReturnType<typeof saveLifestyleUseCase>;
