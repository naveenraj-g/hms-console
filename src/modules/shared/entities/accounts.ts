import { z } from "zod";

/** A person in the signed-in user's organisation, as IAM lists them. */
export interface OrgMember {
  userId: string;
  name: string;
  email: string;
  /** IAM organisation role slugs, e.g. "practitioner-doctor". */
  roles: string[];
}

export interface MemberChoice extends OrgMember {
  /** Set when this person is already linked to ANOTHER record (one record of a kind per user). */
  linkedTo?: string;
}

/** What the "Link user account" dialog shows for one record: the linked user and ONE page of people. */
export interface UserAccount {
  /** The linked user; `member` is null when they are no longer in the organisation. */
  linked: { userId: string; member: OrgMember | null } | null;
  choices: MemberChoice[];
  /** Everyone matching the search and role, not only this page. */
  total: number;
  /** The roles found among the people who can be linked, for the filter buttons. */
  roles: string[];
}

/** People shown at first, and added by each "Load more". */
export const MEMBERS_PAGE = 10;

/** The dialog's query. It comes from the address (untrusted): anything odd falls back to "no filter". */
export const MemberQuerySchema = z.object({
  q: z.string().trim().max(100).catch(""),
  role: z.string().regex(/^[A-Za-z0-9_-]{0,64}$/).catch(""),
  offset: z.coerce.number().int().min(0).catch(0),
});
export type MemberQuery = z.infer<typeof MemberQuerySchema>;

/** Who may be linked to a practitioner: anyone who is more than a patient. */
export const isStaff = (member: OrgMember) => member.roles.some((role) => role !== "patient");

/** Who may be linked to a patient record. A staff member who also has the patient role counts. */
export const isPatientMember = (member: OrgMember) => member.roles.includes("patient");

/** "front-office-outpatient" as "Front office outpatient". Role names are IAM data, so they are not translated. */
export const roleLabel = (role: string) => {
  const words = role.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
