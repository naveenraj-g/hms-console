import { z } from "zod";
import {
  AddressFieldsSchema,
  AddressSchema,
  CodeableConceptSchema,
  ContactPointSchema,
  HumanNameSchema,
  IdentifierSchema,
  ReferenceSchema,
  emptyAddress,
  emptyCodeableConcept,
  emptyHumanName,
  emptyReference,
} from "@/modules/shared/entities/fhir";
import type { HierarchyNodeBase } from "@/modules/shared/entities/hierarchy";
import type { TableQueryConfig } from "@/modules/shared/entities/table/search-params";

/**
 * An Organization (a hospital, department or clinic) as the application sees it: the form model below
 * plus the server's id and last-change time. Deliberately NOT the FHIR resource: all FHIR knowledge
 * (element names, the wire format) lives in `server/infrastructure/organizations/organization.mapper.ts`.
 */
export type Organization = TOrganizationForm & {
  id: string;
  /** ISO timestamp of the last change on the FHIR server. */
  lastUpdated?: string;
};

/** The URL query of the organizations table: which columns sort or filter, and the page sizes. */
export const organizationsQueryConfig = {
  pageSizes: [10, 20, 50],
  sortableColumns: ["name", "lastUpdated"],
  filterableColumns: ["active"],
  defaultSort: [{ id: "name", desc: false }],
  maxSearchLength: 80,
} as const satisfies TableQueryConfig;

/** Another name the organization is known by (an object so the form's field array can hold it). */
const AliasSchema = z.object({ value: z.string().trim().min(1).max(120) });

/** A person or office to contact at the organization (FHIR `Organization.contact`). */
export const OrganizationContactSchema = z.object({
  /** What the contact is for: administrative, billing, HR, ... (coded). */
  purpose: CodeableConceptSchema,
  name: HumanNameSchema,
  telecoms: z.array(ContactPointSchema).max(10),
  address: AddressFieldsSchema,
});
export type OrganizationContact = z.infer<typeof OrganizationContactSchema>;

/**
 * The create and edit form, shared by the browser form and the server action (so both validate the same
 * way). It covers the whole FHIR R4 Organization except extensions. Every value is a string, boolean or a list of such objects: what form
 * inputs hold. Messages are not written here: Zod's issues become translation keys.
 */
export const OrganizationFormSchema = z.object({
  name: z.string().trim().min(1).max(120),
  active: z.boolean(),
  /** Kind of organization (hospital, department, ...), from the `organization-type` value set. */
  types: z.array(CodeableConceptSchema).max(10),
  aliases: z.array(AliasSchema).max(20),
  /** The parent organization, as a link ("Organization/123" and its name). Empty for none. */
  partOf: ReferenceSchema,
  identifiers: z.array(IdentifierSchema).max(20),
  telecoms: z.array(ContactPointSchema).max(20),
  addresses: z.array(AddressSchema).max(10),
  contacts: z.array(OrganizationContactSchema).max(20),
  /** Endpoints (systems the organization can be reached at electronically), as links to Endpoint records. */
  endpoints: z.array(ReferenceSchema).max(20),
});
export type TOrganizationForm = z.infer<typeof OrganizationFormSchema>;

/** The update form: the same fields plus the id of the organization being edited. */
export const OrganizationUpdateSchema = OrganizationFormSchema.extend({ id: z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/) });
export type TOrganizationUpdate = z.infer<typeof OrganizationUpdateSchema>;

/** A new organization: active, nothing else filled in. A function so each form gets fresh arrays. */
export const emptyOrganizationForm = (): TOrganizationForm => ({
  name: "",
  active: true,
  types: [],
  aliases: [],
  partOf: emptyReference(),
  identifiers: [],
  telecoms: [],
  addresses: [],
  contacts: [],
  endpoints: [],
});

export const emptyOrganizationContact = (): OrganizationContact => ({
  purpose: emptyCodeableConcept(),
  name: emptyHumanName(),
  telecoms: [],
  address: emptyAddress(),
});

/** What the table shows per row (plain strings, ready to render). */
export interface OrganizationRow {
  id: string;
  name: string;
  active: boolean;
  phone: string;
  email: string;
  city: string;
  lastUpdated: string;
}

/** A node of the organization tree (`partOf`): a short summary, the full record is read when opened. */
export interface OrganizationTreeNode extends HierarchyNodeBase {
  active: boolean;
  /** Kind of organization, e.g. "Hospital Department" (the first type's text or name; empty when none). */
  type: string;
}
