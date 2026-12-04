import type { FhirJsonCreatable, ResourceService, ViewableResource } from "@/modules/shared/server/fhir/resource-service";
import type { UserLinkable } from "@/modules/shared/server/fhir/user-link";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { Patient, TPatientForm } from "../../entities/patient";

export type PatientSortField = "name" | "birthDate" | "lastUpdated";

/** What the application needs from Patient data (the "port"); the tenant comes from the actor's token. */
export type PatientsService = ResourceService<Patient, TPatientForm, PatientSortField> & FhirJsonCreatable<Patient> &
  ViewableResource<Patient> &
  UserLinkable<Patient, PatientSortField> & {
    /** Self-registration: creates the patient and links it to the calling user in one step. */
    createMine(actor: Actor, command: TPatientForm): Promise<Patient>;
  };
