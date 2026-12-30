"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { SetBedStatusSchema } from "@/modules/shared/entities/admission";
import { setBedStatusController } from "../../interface-adapters/beds";

/** The coordinator marks a bed free, being cleaned, closed or isolated (a bed with a patient is freed by discharging). */
export const setBedStatusAction = permissionAction("location:update")
  .metadata({ name: "inpatient.bed.setStatus" })
  .inputSchema(SetBedStatusSchema)
  .action(async ({ parsedInput }) => {
    await setBedStatusController(parsedInput);
    return { id: parsedInput.placeId };
  });
