/** A person in the signed-in user's organisation, as IAM lists them. */
export interface StaffMember {
  userId: string;
  name: string;
  email: string;
  /** IAM organisation role slugs, e.g. "practitioner-doctor". */
  roles: string[];
}

export interface StaffChoice extends StaffMember {
  /** Set when this person is already linked to ANOTHER practitioner (one practitioner per user). */
  linkedTo?: string;
}

/** What the "Link user account" dialog shows for one practitioner. */
export interface PractitionerAccount {
  /** The linked user; `member` is null when they are no longer in the organisation. */
  linked: { userId: string; member: StaffMember | null } | null;
  staff: StaffChoice[];
}

/** Patients sign in too, but are never practitioners. */
export const isStaff = (member: StaffMember) => member.roles.some((role) => role !== "patient");

/** "front-office-outpatient" as "Front office outpatient". Role names are IAM data, so they are not translated. */
export const roleLabel = (role: string) => {
  const words = role.replace(/[-_]+/g, " ").trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
};
