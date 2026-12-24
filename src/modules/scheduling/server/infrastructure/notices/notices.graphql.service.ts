import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { NoticesService, PatientContact, PatientContactService } from "../../domain/notices.service";
import { createCommunication, getPatientContact } from "./notices.documents";

/** Notices (Communications) saved through the gateway. */
export class NoticesGraphqlService implements NoticesService {
  constructor(private readonly gateway: GraphQLClient) {}

  async create(actor: Actor, resource: Record<string, unknown>): Promise<{ id: string }> {
    const data = await this.gateway.execute(createCommunication(resource), actor);
    return { id: data.createFhirCommunication.id };
  }
}

/** The patient's name and contact points, read through the gateway. */
export class PatientContactGraphqlService implements PatientContactService {
  constructor(private readonly gateway: GraphQLClient) {}

  async get(actor: Actor, patientId: string): Promise<PatientContact | null> {
    const { getFhirPatient: patient } = await this.gateway.execute(getPatientContact(patientId), actor);
    const name = patient.name?.[0];
    const written = name?.text?.trim() || [...(name?.given ?? []), name?.family ?? ""].join(" ").trim();
    const points = (patient.telecom ?? []).filter((point) => point.value?.trim());
    const email = points.find((point) => point.system === "email")?.value?.trim();
    // A mobile number first (WhatsApp needs one), then any phone.
    const phones = points.filter((point) => point.system === "phone");
    const phone = (phones.find((point) => point.use === "mobile") ?? phones[0])?.value?.trim();
    return { name: written, ...(email && { email }), ...(phone && { phone }) };
  }
}
