import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { FhirJsonCreatable, ResourceService, ViewableResource } from "@/modules/shared/server/fhir/resource-service";
import type { UserLinkable } from "@/modules/shared/server/fhir/user-link";
import type { Practitioner, TPractitionerForm } from "../../entities/practitioner";

export type PractitionerSortField = "name" | "lastUpdated";

/** What the application needs from Practitioner data (the "port"); the tenant comes from the actor's token. */
/** Which user each practitioner is linked to (null: none). */
export interface PractitionerLink {
  practitionerId: string;
  name: string;
  userId: string | null;
}

export type PractitionersService = { listUserLinks(actor: Actor, include: string): Promise<PractitionerLink[]> } & ResourceService<Practitioner, TPractitionerForm, PractitionerSortField> & FhirJsonCreatable<Practitioner> &
  ViewableResource<Practitioner> &
  UserLinkable<Practitioner, PractitionerSortField>;
