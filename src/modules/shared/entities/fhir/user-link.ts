import { z } from "zod";

/**
 * Which IAM end-user is linked to a Patient or Practitioner record. fhir-server keeps the link on the record
 * itself; it is not a FHIR element and never shows in the resource. A linked user's own "my records" search
 * returns that record.
 */
export interface UserLink {
  /** The Patient or Practitioner id the link belongs to. */
  resourceId: string;
  /** The linked IAM user id (the user's JWT `sub`), or null when the record is not linked. */
  userId: string | null;
}

/** An IAM user id as the browser may send it: plain token characters only, so it is safe to pass on. */
export const UserIdSchema = z.string().trim().regex(/^[A-Za-z0-9_\-.:@]{1,128}$/, "validation.invalidFormat");

/** The id of the record in a link action: a FHIR resource id. */
export const ResourceIdSchema = z.string().regex(/^[A-Za-z0-9\-.]{1,64}$/);

/** Link a user to a record. */
export const LinkUserSchema = z.object({ id: ResourceIdSchema, userId: UserIdSchema });
export type TLinkUser = z.infer<typeof LinkUserSchema>;

/** Remove the link of a record. */
export const UnlinkUserSchema = z.object({ id: ResourceIdSchema });
export type TUnlinkUser = z.infer<typeof UnlinkUserSchema>;
