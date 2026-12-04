import type { Actor } from "@/modules/shared/entities/auth/actor";
import { NotFoundError } from "@/modules/shared/server/errors";
import type { ListQuery, Page } from "@/modules/shared/server/fhir/resource-service";
import { toFhirJson } from "@/modules/shared/server/fhir/fhir-json";
import type { ResourceView } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import type { UserLink } from "@/modules/shared/entities/fhir";
import type { Patient, TPatientForm } from "../../../entities/patient";
import type { PatientsService, PatientSortField } from "../../domain/patients.service";
import { linkFrom } from "@/modules/shared/server/fhir/user-link";
import { createMyPatient, createPatient, deletePatient, getPatient, patientUserLink, searchMyPatients, searchPatients, updatePatient } from "./patient.documents";
import { FIELD_MAP, searchParams, sortParam, toPatient, toFhirInput, toFhirPatch } from "./patient.mapper";

/** Patients from the FHIR gateway over GraphQL: knows the documents and the FHIR mapping, nothing about pages or forms. */
export class PatientsGraphqlService implements PatientsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<PatientSortField>): Promise<Page<Patient>> {
    const params = searchParams(query);
    const data = await this.gateway.execute(searchPatients(this.searchVariables(query, params)), actor);
    const result = data.searchFhirPatients;
    return { items: result.patients.map(toPatient), total: result.total ?? result.patients.length };
  }

  async listMine(actor: Actor, query: ListQuery<PatientSortField>): Promise<Page<Patient>> {
    const params = searchParams(query);
    const data = await this.gateway.execute(searchMyPatients(this.searchVariables(query, params)), actor);
    const result = data.searchMyFhirPatients;
    return { items: result.patients.map(toPatient), total: result.total ?? result.patients.length };
  }

  private searchVariables(query: ListQuery<PatientSortField>, params: ReturnType<typeof searchParams>) {
    return {
      params: params.length > 0 ? params : undefined,
      count: query.pageSize,
      offset: (query.page - 1) * query.pageSize,
      sort: sortParam(query.sort),
    };
  }

  async get(actor: Actor, id: string): Promise<Patient> {
    const data = await this.gateway.execute(getPatient(id), actor);
    if (!data.getFhirPatient) throw new NotFoundError();
    return toPatient(data.getFhirPatient);
  }

  async view(actor: Actor, id: string): Promise<ResourceView<Patient>> {
    const data = await this.gateway.execute(getPatient(id), actor);
    const node = data.getFhirPatient;
    if (!node) throw new NotFoundError();
    return { entity: toPatient(node), fhir: toFhirJson("Patient", node) };
  }

  async create(actor: Actor, command: TPatientForm): Promise<Patient> {
    const data = await this.gateway.execute(createPatient(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toPatient(data.createFhirPatient);
  }

  async createMine(actor: Actor, command: TPatientForm): Promise<Patient> {
    const data = await this.gateway.execute(createMyPatient(toFhirInput(command)), actor, { fieldMap: FIELD_MAP });
    return toPatient(data.createFhirPatient);
  }

  async getUserLink(actor: Actor, id: string): Promise<UserLink> {
    const data = await this.gateway.execute(patientUserLink.get(id), actor);
    return linkFrom(data, patientUserLink.getField);
  }

  async linkUser(actor: Actor, id: string, userId: string): Promise<UserLink> {
    const data = await this.gateway.execute(patientUserLink.link(id, userId), actor);
    return linkFrom(data, patientUserLink.linkField);
  }

  async unlinkUser(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(patientUserLink.unlink(id), actor);
  }

  async createFromFhir(actor: Actor, resource: Record<string, unknown>): Promise<Patient> {
    // No field map: the FHIR server's errors keep their element paths (there is no form to put them on).
    const data = await this.gateway.execute(createPatient(resource), actor);
    return toPatient(data.createFhirPatient);
  }

  async update(actor: Actor, id: string, command: TPatientForm): Promise<Patient> {
    const data = await this.gateway.execute(updatePatient(id, toFhirPatch(command)), actor, { fieldMap: FIELD_MAP });
    return toPatient(data.updateFhirPatient);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    await this.gateway.execute(deletePatient(id), actor);
  }
}
