import type { Organization, OrganizationRow } from "../../../entities/organization";

/** An Organization as a table row: plain strings the UI can render directly. */
export function toOrganizationRow(organization: Organization): OrganizationRow {
  const phone = organization.telecoms.find((point) => point.system === "phone")?.value;
  const email = organization.telecoms.find((point) => point.system === "email")?.value;
  const address = organization.addresses[0];
  return {
    id: organization.id,
    name: organization.name,
    active: organization.active,
    phone: phone ?? "",
    email: email ?? "",
    city: address?.city ?? "",
    lastUpdated: organization.lastUpdated ?? "",
  };
}
