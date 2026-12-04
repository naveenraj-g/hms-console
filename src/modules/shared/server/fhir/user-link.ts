import { z } from "zod";
import type { Actor } from "@/modules/shared/entities/auth/actor";
import type { UserLink } from "@/modules/shared/entities/fhir";
import { UpstreamBadResponseError } from "@/modules/shared/server/errors";
import type { GraphQLOperation } from "@/modules/shared/server/graphql";
import type { ListQuery, Page } from "./resource-service";

/**
 * What Patient and Practitioner add to their service port: the IAM user who acts as the record. The gateway
 * serves these (`searchMyFhir<Plural>`, `getFhir<Type>UserLink`, `linkFhir<Type>User`, `unlinkFhir<Type>User`)
 * for these two resources only. Reading needs `<resource>:read`, linking and unlinking `<resource>:link`.
 */
export interface UserLinkable<Entity, Sort extends string = string> {
  /** The same search as `list`, limited to the records linked to the calling user. */
  listMine(actor: Actor, query: ListQuery<Sort>): Promise<Page<Entity>>;
  getUserLink(actor: Actor, id: string): Promise<UserLink>;
  /** Replaces any previous link. A user can be linked to at most one record per organisation (the gateway refuses a second). */
  linkUser(actor: Actor, id: string, userId: string): Promise<UserLink>;
  /** Safe to repeat. The record itself is untouched. */
  unlinkUser(actor: Actor, id: string): Promise<void>;
}

const LinkNodeSchema = z.object({ resourceId: z.string(), userId: z.string().nullish() });
const SELECTION = "resourceId userId";

/** The gateway's `{ resourceId, userId }` answer to our `UserLink`. */
export const toUserLink = (node: z.infer<typeof LinkNodeSchema>): UserLink => ({ resourceId: node.resourceId, userId: node.userId ?? null });

type LinkNode = z.infer<typeof LinkNodeSchema>;

/** The answer's field named `field`, as a `UserLink` (a missing field is a bad answer from the gateway). */
export function linkFrom(data: Record<string, LinkNode>, field: string): UserLink {
  const node = data[field];
  if (!node) throw new UpstreamBadResponseError("The gateway answer has no user link", { field });
  return toUserLink(node);
}

/** The three user-link documents of one resource type (`Patient`, `Practitioner`). */
export function userLinkDocuments(type: "Patient" | "Practitioner") {
  const getField = `getFhir${type}UserLink`;
  const linkField = `linkFhir${type}User`;
  const unlinkField = `unlinkFhir${type}User`;

  return {
    getField,
    linkField,
    unlinkField,
    get: (id: string): GraphQLOperation<Record<string, LinkNode>> => ({
      name: `Get${type}UserLink`,
      query: `query Get${type}UserLink($id: String!) { ${getField}(id: $id) { ${SELECTION} } }`,
      variables: { id },
      schema: z.object({ [getField]: LinkNodeSchema }),
    }),
    link: (id: string, userId: string): GraphQLOperation<Record<string, LinkNode>> => ({
      name: `Link${type}User`,
      query: `mutation Link${type}User($id: String!, $userId: String!) { ${linkField}(id: $id, userId: $userId) { ${SELECTION} } }`,
      variables: { id, userId },
      schema: z.object({ [linkField]: LinkNodeSchema }),
    }),
    unlink: (id: string): GraphQLOperation<Record<string, boolean>> => ({
      name: `Unlink${type}User`,
      query: `mutation Unlink${type}User($id: String!) { ${unlinkField}(id: $id) }`,
      variables: { id },
      schema: z.object({ [unlinkField]: z.boolean() }),
    }),
  };
}
