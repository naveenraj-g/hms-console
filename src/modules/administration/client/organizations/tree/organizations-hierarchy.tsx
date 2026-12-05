"use client";

import { useTranslations } from "next-intl";
import { Building2Icon, PlusIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Link } from "@/i18n/navigation";
import { HierarchyTree, useHierarchy } from "@/modules/shared/client/hierarchy";
import type { OrganizationTreeNode } from "../../../entities/organization";
import type { deleteOrganizationAction } from "../../../server/actions/organizations";
import { OrganizationRowActions } from "../tables/organization-row-actions";

/**
 * The organizations as a tree: each one inside the one it is part of. Only the top level is read at first; a branch is
 * read when it is opened. Each row has the same menu as the table (quick view, edit, delete) and "Add inside", which
 * opens the create form with that organization already chosen as the parent.
 */
export function OrganizationsHierarchy({ canCreate, canUpdate, canDelete, deleteAction }: { canCreate: boolean; canUpdate: boolean; canDelete: boolean; deleteAction: typeof deleteOrganizationAction }) {
  const t = useTranslations("administration.organizations.tree");
  const h = useTranslations("fhirForm.hierarchy");
  const tree = useHierarchy<OrganizationTreeNode>("/api/administration/organizations/tree");

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("title")}</CardTitle>
        <CardDescription>{t("description")}</CardDescription>
        <CardAction className="flex gap-1.5">
          <Button type="button" variant="outline" size="sm" disabled={tree.expandingAll} onClick={() => void tree.expandAll()}>
            {tree.expandingAll ? h("expandingAll") : h("expandAll")}
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={tree.collapseAll}>
            {h("collapseAll")}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <HierarchyTree
          tree={tree}
          label={t("label")}
          renderNode={(node) => (
            <>
              <Building2Icon className="size-4 shrink-0 text-primary" aria-hidden="true" />
              <span title={node.name} className="truncate font-medium">{node.name}</span>
              {node.type ? <Badge variant="secondary" className="shrink-0">{node.type}</Badge> : null}
              {!node.active ? <Badge variant="outline" className="shrink-0">{t("inactive")}</Badge> : null}
              {node.childCount > 0 ? <span className="ms-auto shrink-0 text-xs tabular-nums text-muted-foreground">{h("inside", { count: node.childCount })}</span> : null}
            </>
          )}
          renderActions={(node) => (
            <OrganizationRowActions
              row={node}
              canUpdate={canUpdate}
              canDelete={canDelete}
              deleteAction={deleteAction}
              returnView="tree"
              onDeleted={tree.reload}
              extraItems={
                canCreate && node.active ? (
                  <DropdownMenuItem render={<Link href={`/administration/organizations/new?partOf=${encodeURIComponent(node.id)}&view=tree`} />}>
                    <PlusIcon /> {t("addChild")}
                  </DropdownMenuItem>
                ) : undefined
              }
            />
          )}
          empty={
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Building2Icon />
                </EmptyMedia>
                <EmptyTitle>{t("empty.title")}</EmptyTitle>
                <EmptyDescription>{t("empty.description")}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          }
        />
      </CardContent>
    </Card>
  );
}
