import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ValidationError } from "@/modules/shared/server/errors";
import type { SaveVitalsInput } from "../../../entities/vitals";
import { VITAL_CHOICES, VITAL_FIELDS, emptyVitals } from "../../../entities/vitals";
import type { VitalsService } from "../../domain/vitals.service";

/** Adds a reading (no `readingId`) or changes one. The first reading starts the visit's encounter. */
export const saveVitalsUseCase =
  (service: VitalsService) =>
  (actor: Actor, input: SaveVitalsInput): Promise<void> => {
    const values = emptyVitals();
    for (const field of VITAL_FIELDS) values[field.name] = input[field.name].trim();
    for (const choice of VITAL_CHOICES) values[choice.name] = input[choice.name];
    values.comment = input.comment.trim();

    // The time the reading was taken: the nurse's own, never in the future (a few minutes of clock difference are allowed).
    const takenAt = input.takenAt === "" ? null : new Date(input.takenAt).toISOString();
    if (takenAt && Date.parse(takenAt) > Date.now() + 5 * 60_000) throw new ValidationError("The time taken cannot be in the future", { takenAt: ["validation.invalidType"] });

    return input.readingId === "" ? service.add(actor, input.appointmentId, values, takenAt) : service.edit(actor, input.appointmentId, input.readingId, values, takenAt);
  };

export type SaveVitals = ReturnType<typeof saveVitalsUseCase>;
