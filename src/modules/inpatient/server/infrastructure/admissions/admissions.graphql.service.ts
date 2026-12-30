import type { Admission, AdmissionInput } from "@/modules/shared/entities/admission";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ConflictError, NotFoundError } from "@/modules/shared/server/errors";
import { cancelStay, createStay, dischargeStay, readStays, requireFreePlace, startStay, transferStay, viewStay } from "@/modules/shared/server/encounters/inpatient";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { InpatientAdmissionsService } from "../../domain/admissions.service";
import { getPatient } from "../patients/patient.documents";

/** The inpatient stays through the gateway, with the coordinator's own token (needs `encounter:create|read|update`, `location:read|update`). */
export class InpatientAdmissionsGraphqlService implements InpatientAdmissionsService {
  constructor(private readonly gateway: GraphQLClient) {}

  listForPatient(actor: Actor, patientId: string): Promise<Admission[]> {
    return readStays(this.gateway, actor, [{ name: "patient", value: `Patient/${patientId}` }]);
  }

  listPlanned(actor: Actor): Promise<Admission[]> {
    return readStays(this.gateway, actor, [{ name: "status", value: "planned" }]);
  }

  listInHospital(actor: Actor): Promise<Admission[]> {
    return readStays(this.gateway, actor, [{ name: "status", value: "in-progress" }]);
  }

  async create(actor: Actor, input: AdmissionInput): Promise<string> {
    if (!(await this.gateway.execute(getPatient(input.patientId), actor)).getFhirPatient) throw new NotFoundError("This patient was not found");
    const now = input.mode === "now";
    // One stay at a time: a patient who is already in the hospital is not admitted again.
    if (now) {
      const inHospital = await readStays(this.gateway, actor, [
        { name: "patient", value: `Patient/${input.patientId}` },
        { name: "status", value: "in-progress" },
      ]);
      if (inHospital.length > 0) throw new ConflictError("This patient is already admitted");
    }
    const place = await requireFreePlace(this.gateway, actor, input.placeId);
    return createStay(this.gateway, actor, {
      patientId: input.patientId,
      place,
      status: now ? "in-progress" : "planned",
      plannedStart: now ? undefined : input.plannedStart,
      plannedEnd: now ? undefined : input.plannedEnd,
      reason: input.reason,
    });
  }

  start(actor: Actor, id: string, placeId: string): Promise<void> {
    return startStay(this.gateway, actor, id, placeId);
  }

  view(actor: Actor, id: string) {
    return viewStay(this.gateway, actor, id);
  }

  transfer(actor: Actor, id: string, placeId: string): Promise<void> {
    return transferStay(this.gateway, actor, id, placeId);
  }

  cancel(actor: Actor, id: string): Promise<void> {
    return cancelStay(this.gateway, actor, id);
  }

  discharge(actor: Actor, id: string): Promise<void> {
    return dischargeStay(this.gateway, actor, id);
  }
}
