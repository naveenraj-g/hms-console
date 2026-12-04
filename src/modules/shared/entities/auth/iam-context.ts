/**
 * What IAM tells us about a signed-in user (its OIDC userinfo claims). Framework-free.
 * Everything here is data from another system: `parseIamContext` keeps only well-formed parts.
 */

/** One entry of an app's menu in IAM. IAM has already removed the nodes the user has no permission for. */
export interface IamMenuNode {
  id: string;
  label: string;
  slug: string;
  /** A lucide icon name such as "layout-dashboard". */
  icon: string | null;
  href: string | null;
  /** "GROUP" or "ITEM". */
  type: string;
  /** False for routes that exist only to carry a permission key, so they stay out of menus. */
  isVisible: boolean;
  permissionKeys: string[];
  children: IamMenuNode[];
}

/** An application registered in IAM (for example a hospital module) with its menu tree. */
export interface IamApp {
  id: string;
  name: string;
  slug: string;
  menus: IamMenuNode[];
}

export interface IamOrganization {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
}

export interface IamContext {
  /** The organisation (tenant) the user is acting for. The FHIR gateway scopes every request by it. */
  activeOrganizationId: string | null;
  activeRole: string | null;
  /** Where IAM wants this role to land after sign-in. Untrusted: validate before redirecting. */
  activeRoleRedirectUrl: string | null;
  apps: IamApp[];
  /** Permission keys of the active organisation and role, e.g. "patient:read". */
  permissions: string[];
  organizations: IamOrganization[];
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;
const asString = (value: unknown) => (typeof value === "string" && value ? value : null);
const asStrings = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

// Menus are trees; a hostile or broken response must not be able to recurse without end.
const MAX_MENU_DEPTH = 6;

function parseNode(raw: unknown, depth: number): IamMenuNode | null {
  if (!isRecord(raw) || depth > MAX_MENU_DEPTH) return null;
  const id = asString(raw.id);
  const label = asString(raw.label);
  if (!id || !label) return null;
  return {
    id,
    label,
    slug: asString(raw.slug) ?? id,
    icon: asString(raw.icon),
    href: asString(raw.href),
    type: asString(raw.type) ?? "ITEM",
    isVisible: raw.isVisible !== false,
    permissionKeys: asStrings(raw.permissionKeys),
    children: asArray(raw.children).flatMap((child) => parseNode(child, depth + 1) ?? []),
  };
}

export function parseIamContext(claims: unknown): IamContext {
  const c = isRecord(claims) ? claims : {};
  return {
    activeOrganizationId: asString(c.activeOrganizationId),
    activeRole: asString(c.activeRole),
    activeRoleRedirectUrl: asString(c.activeRoleRedirectUrl),
    apps: asArray(c.apps).flatMap((raw): IamApp[] => {
      if (!isRecord(raw)) return [];
      const id = asString(raw.id);
      const name = asString(raw.name);
      const slug = asString(raw.slug);
      if (!id || !name || !slug) return [];
      return [{ id, name, slug, menus: asArray(raw.menus).flatMap((node) => parseNode(node, 0) ?? []) }];
    }),
    permissions: asStrings(c.permissions),
    organizations: asArray(c.organizations).flatMap((raw): IamOrganization[] => {
      if (!isRecord(raw)) return [];
      const id = asString(raw.id);
      const name = asString(raw.name);
      return id && name ? [{ id, name, slug: asString(raw.slug) ?? id, logo: asString(raw.logo) }] : [];
    }),
  };
}
