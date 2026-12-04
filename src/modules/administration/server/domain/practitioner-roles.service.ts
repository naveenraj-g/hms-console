import type { FhirJsonCreatable, ResourceService, ViewableResource } from "@/modules/shared/server/fhir/resource-service";
import type { PractitionerRole, TPractitionerRoleForm } from "../../entities/practitioner-role";

export type PractitionerRoleSortField = "lastUpdated";

/** What the application needs from PractitionerRole data (the "port"); the tenant comes from the actor's token. */
export type PractitionerRolesService = ResourceService<PractitionerRole, TPractitionerRoleForm, PractitionerRoleSortField> & FhirJsonCreatable<PractitionerRole> & ViewableResource<PractitionerRole>;
