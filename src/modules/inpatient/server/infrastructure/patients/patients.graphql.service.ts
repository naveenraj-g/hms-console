import type { Actor } from "@/modules/shared/entities/auth/actor";
import { ageInYears } from "@/modules/shared/entities/datetime";
import { humanName, patientIdentifier, type Raw } from "@/modules/shared/server/fhir/fhir-json";
import { toSortParam, type ListQuery, type Page, type SearchParam } from "@/modules/shared/server/fhir/resource-service";
import type { GraphQLClient } from "@/modules/shared/server/graphql";
import { findMyPractitionerId } from "@/modules/shared/server/vitals/vitals.documents";
import type { InpatientPatient, InpatientPatientSort } from "../../../entities/inpatient-patient";
import type { InpatientPatientsService } from "../../domain/patients.service";
import { getPatient, searchPatients, type PatientNode } from "./patient.documents";

function toPatient(node: PatientNode): InpatientPatient {
  return {
    id: node.id,
    name: humanName(node.name) || node.id,
    identifier: patientIdentifier({ identifier: node.identifier } as Raw),
    gender: node.gender ?? "",
    age: String(ageInYears(node.birthDate ?? "", new Date()) ?? ""),
  };
}

/** What was typed: digits make it an identifier search, anything else a part of the name. Only active patients are listed. */
function searchParams(search: string): SearchParam[] {
  const text = search.replace(/[|,$]/g, " ").trim();
  const params: SearchParam[] = [{ name: "active", value: "true" }];
  if (text) params.push(/\d/.test(text) ? { name: "identifier", value: text } : { name: "name:contains", value: text });
  return params;
}

/** The clinic's patients, from the gateway. */
export class InpatientPatientsGraphqlService implements InpatientPatientsService {
  constructor(private readonly gateway: GraphQLClient) {}

  async list(actor: Actor, query: ListQuery<InpatientPatientSort>): Promise<Page<InpatientPatient>> {
    const data = await this.gateway.execute(
      searchPatients({
        params: searchParams(query.search),
        count: query.pageSize,
        offset: (query.page - 1) * query.pageSize,
        sort: toSortParam(query.sort, { name: "family", lastUpdated: "_lastUpdated" }),
      }),
      actor,
    );
    const result = data.searchFhirPatients;
    return { items: result.patients.map(toPatient), total: result.total ?? result.patients.length };
  }

  async get(actor: Actor, id: string): Promise<InpatientPatient | null> {
    const node = (await this.gateway.execute(getPatient(id), actor)).getFhirPatient;
    return node ? toPatient(node) : null;
  }

  async me(actor: Actor): Promise<{ id: string } | null> {
    const data = await this.gateway.execute(findMyPractitionerId(), actor);
    const mine = data.searchMyFhirPractitioners.practitioners[0];
    return mine ? { id: mine.id } : null;
  }
}
