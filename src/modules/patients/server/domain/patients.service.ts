import type { ResourceService, ViewableResource } from "@/modules/shared/server/fhir/resource-service";
import type { Patient, TPatientForm } from "../../entities/patient";

export type PatientSortField = "name" | "birthDate" | "lastUpdated";

/** What the application needs from Patient data (the "port"); the tenant comes from the actor's token. */
export type PatientsService = ResourceService<Patient, TPatientForm, PatientSortField> & ViewableResource<Patient>;
