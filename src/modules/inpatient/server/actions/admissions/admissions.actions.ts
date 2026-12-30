"use server";

import { permissionAction } from "@/modules/shared/server/actions";
import { AdmissionIdSchema, AdmissionSchema, StartAdmissionSchema, TransferAdmissionSchema } from "@/modules/shared/entities/admission";
import {
  cancelAdmissionController,
  createAdmissionController,
  dischargeAdmissionController,
  startAdmissionController,
  transferAdmissionController,
} from "../../interface-adapters/admissions";

/** The coordinator admits a patient directly: planned for later, or in a bed now. */
export const createAdmissionAction = permissionAction("encounter:create")
  .metadata({ name: "inpatient.admission.create" })
  .inputSchema(AdmissionSchema)
  .action(async ({ parsedInput }) => createAdmissionController(parsedInput));

/** The patient has come: a planned stay becomes in progress (optionally in another place). */
export const startAdmissionAction = permissionAction("encounter:update")
  .metadata({ name: "inpatient.admission.start" })
  .inputSchema(StartAdmissionSchema)
  .action(async ({ parsedInput }) => {
    await startAdmissionController(parsedInput);
    return { id: parsedInput.encounterId };
  });

/** A patient who is in the hospital moves to another bed or room (needs `encounter:update` and `location:update`). */
export const transferAdmissionAction = permissionAction("encounter:update")
  .metadata({ name: "inpatient.admission.transfer" })
  .inputSchema(TransferAdmissionSchema)
  .action(async ({ parsedInput }) => {
    await transferAdmissionController(parsedInput);
    return { id: parsedInput.encounterId };
  });

export const cancelAdmissionAction = permissionAction("encounter:update")
  .metadata({ name: "inpatient.admission.cancel" })
  .inputSchema(AdmissionIdSchema)
  .action(async ({ parsedInput }) => {
    await cancelAdmissionController(parsedInput.encounterId);
    return { id: parsedInput.encounterId };
  });

export const dischargeAdmissionAction = permissionAction("encounter:update")
  .metadata({ name: "inpatient.admission.discharge" })
  .inputSchema(AdmissionIdSchema)
  .action(async ({ parsedInput }) => {
    await dischargeAdmissionController(parsedInput.encounterId);
    return { id: parsedInput.encounterId };
  });
