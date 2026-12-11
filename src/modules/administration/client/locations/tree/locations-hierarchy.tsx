"use client";

import { useEffect } from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { BedDoubleIcon, BuildingIcon, ChevronRightIcon, DoorOpenIcon, LayersIcon, LayoutGridIcon, MapPinIcon, PencilIcon, PlusIcon } from "lucide-react";
import { parseAsString, useQueryState } from "nuqs";
import { Badge } from "@/components/ui/badge";
import { statusTone } from "@/modules/shared/entities/status-tone";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { HierarchyTree, useHierarchy, type HierarchyController } from "@/modules/shared/client/hierarchy";
import { useErrorText } from "@/modules/shared/client/forms";
import { hierarchyKeys } from "@/modules/shared/client/query/keys";
import { FhirJsonBlock } from "@/modules/shared/client/quick-view";
import type { ActionError } from "@/modules/shared/entities/errors";
import type { HierarchyContext } from "@/modules/shared/entities/hierarchy";
import { canContainLocations, type Location, type LocationTreeNode } from "../../../entities/location";
import type { deleteLocationAction } from "../../../server/actions/locations";
import { LocationDetails } from "../tables/location-details";
import { LocationRowActions } from "../tables/location-row-actions";

const TREE_ENDPOINT = "/api/administration/locations/tree";

/** The icon of a kind of place (FHIR location-physical-type codes); anything else gets a pin. */
function TypeIcon({ code, className }: { code: string; className?: string }) {
  switch (code) {
    case "bu":
      return <BuildingIcon className={className} aria-hidden="true" />;
    case "lvl":
    case "wi":
      return <LayersIcon className={className} aria-hidden="true" />;
    case "wa":
    case "ro":
      return <DoorOpenIcon className={className} aria-hidden="true" />;
    case "area":
      return <LayoutGridIcon className={className} aria-hidden="true" />;
    case "bd":
      return <BedDoubleIcon className={className} aria-hidden="true" />;
    default:
      return <MapPinIcon className={className} aria-hidden="true" />;
  }
}

const OPERATIONAL = ["U", "O", "H", "I", "C", "K"] as const;
type Operational = (typeof OPERATIONAL)[number];
const OPERATIONAL_TONE = { U: "success", O: "warning", H: "caution", I: "danger", K: "danger", C: "neutral" } as const;
const isOperational = (code: string): code is Operational => (OPERATIONAL as readonly string[]).includes(code);

interface Permissions {
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
}

/**
 * The locations as a containment tree beside the selected location. The tree is read lazily (the top level first, a
 * branch when it is opened); the selected location is read in one request with its FHIR JSON, its chain of parents
 * and what is inside it. The selection is in the address (`?selected=`), so a place can be shared and survives a refresh.
 */
export function LocationsHierarchy({ canCreate, canUpdate, canDelete, deleteAction }: Permissions & { deleteAction: typeof deleteLocationAction }) {
  const t = useTranslations("administration.locations.tree");
  const h = useTranslations("fhirForm.hierarchy");
  const tree = useHierarchy<LocationTreeNode>(TREE_ENDPOINT);
  const [selected, setSelected] = useQueryState("selected", parseAsString.withOptions({ history: "replace", shallow: true }));

  // On large screens the two panes fill what is left of the screen under the page title (the page gives its container the
  // height of the screen below the top bar when it contains `data-fill-height`) and scroll inside themselves, so a long
  // record never makes the whole page grow and nothing is guessed about how tall the title block is.
  return (
    <div data-fill-height className="grid grid-cols-1 gap-4 lg:min-h-[28rem] lg:flex-1 lg:grid-cols-12">
      <Card className="lg:col-span-5 lg:h-full lg:min-h-0">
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
        <CardContent className="max-h-[60dvh] min-h-64 overflow-y-auto lg:max-h-none lg:min-h-0 lg:flex-1">
          <HierarchyTree
            tree={tree}
            label={t("label")}
            selectedId={selected}
            onSelect={(node) => void setSelected(node.id)}
            renderNode={(node) => <LocationRowContent node={node} />}
            renderActions={(node) => (
              <LocationRowActions
                row={node}
                canUpdate={canUpdate}
                canDelete={canDelete}
                deleteAction={deleteAction}
                onDeleted={() => {
                  tree.reload();
                  if (selected === node.id) void setSelected(null);
                }}
                extraItems={
                  canCreate && node.status === "active" && canContainLocations(node.physicalTypeCode) ? (
                    <DropdownMenuItem render={<Link href={`/administration/locations/new?partOf=${encodeURIComponent(node.id)}`} />}>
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
                    <MapPinIcon />
                  </EmptyMedia>
                  <EmptyTitle>{t("empty.title")}</EmptyTitle>
                  <EmptyDescription>{t("empty.description")}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            }
          />
        </CardContent>
      </Card>

      <Card className="lg:col-span-7 lg:h-full lg:min-h-0">
        {selected ? (
          <LocationDetailPane key={selected} id={selected} tree={tree} canCreate={canCreate} canUpdate={canUpdate} onSelect={(id) => void setSelected(id)} />
        ) : (
          <CardContent className="flex min-h-64 items-center justify-center text-center text-sm text-muted-foreground">{t("detail.none")}</CardContent>
        )}
      </Card>
    </div>
  );
}

/** What a tree row says about a location: its kind, name, bed status, state and how many are inside. */
function LocationRowContent({ node }: { node: LocationTreeNode }) {
  const t = useTranslations("administration.locations");
  const h = useTranslations("fhirForm.hierarchy");

  return (
    <>
      <TypeIcon code={node.physicalTypeCode} className="size-4 shrink-0 text-primary" />
      <span title={node.name} className="truncate font-medium">{node.name}</span>
      {node.physicalTypeCode ? (
        <Badge variant="outline" title={node.physicalType} className="shrink-0 font-mono text-[10px] uppercase">
          {node.physicalTypeCode}
        </Badge>
      ) : null}
      {isOperational(node.operationalStatus) ? <Badge variant={OPERATIONAL_TONE[node.operationalStatus]} className="shrink-0">{t(`tree.operational.${node.operationalStatus}`)}</Badge> : null}
      {node.status && node.status !== "active" ? <Badge variant={statusTone(node.status)} className="shrink-0">{t(`status.${node.status as "suspended" | "inactive"}`)}</Badge> : null}
      {node.childCount > 0 ? <span className="ms-auto shrink-0 text-xs tabular-nums text-muted-foreground">{h("inside", { count: node.childCount })}</span> : null}
    </>
  );
}

async function fetchContext(id: string, signal: AbortSignal): Promise<HierarchyContext<Location, LocationTreeNode>> {
  const response = await fetch(`/api/administration/locations/${encodeURIComponent(id)}/context`, { signal });
  if (!response.ok) throw (await response.json().catch(() => ({ code: "NETWORK" }))) as ActionError;
  return response.json();
}

/** The selected location: where it is (a path you can click), what is inside it, its details and its FHIR JSON. */
function LocationDetailPane({ id, tree, canCreate, canUpdate, onSelect }: { id: string; tree: HierarchyController<LocationTreeNode>; canCreate: boolean; canUpdate: boolean; onSelect: (id: string) => void }) {
  const t = useTranslations("administration.locations.tree.detail");
  const l = useTranslations("administration.locations");
  const q = useTranslations("fhirForm.quickView");
  const text = useErrorText();
  const query = useQuery<HierarchyContext<Location, LocationTreeNode>, ActionError>({
    queryKey: hierarchyKeys.context(TREE_ENDPOINT, id),
    queryFn: ({ signal }) => fetchContext(id, signal),
    placeholderData: keepPreviousData,
  });
  const data = query.data;

  // Opens the branches above the selected place, so it can be found in the tree.
  const ancestorIds = data?.ancestors.map((ancestor) => ancestor.id).join(",");
  useEffect(() => {
    if (ancestorIds) tree.reveal(ancestorIds.split(","));
    // `tree.reveal` is stable per endpoint; the ids are what matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ancestorIds]);

  if (query.isError) {
    return (
      <CardContent role="alert" className="space-y-3 text-sm">
        <p className="text-destructive">{text.code(query.error)}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
          {q("retry")}
        </Button>
      </CardContent>
    );
  }
  if (!data) {
    return (
      <CardContent className="space-y-3" aria-busy="true" aria-label={q("loading")}>
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-7 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
      </CardContent>
    );
  }

  const { entity, ancestors, children } = data;
  const code = entity.physicalType.coding[0]?.code ?? "";
  const typeName = entity.physicalType.text || entity.physicalType.coding[0]?.display || code;
  const canAdd = canCreate && entity.status === "active" && canContainLocations(code);

  return (
    <>
      <CardHeader className="border-b">
        {ancestors.length > 0 ? (
          <nav aria-label={t("path")}>
            <ol className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
              {ancestors.map((ancestor) => (
                <li key={ancestor.id} className="flex items-center gap-1">
                  <button type="button" onClick={() => onSelect(ancestor.id)} className="rounded px-0.5 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60">
                    {ancestor.name}
                  </button>
                  <ChevronRightIcon className="size-3 rtl:rotate-180" aria-hidden="true" />
                </li>
              ))}
              <li aria-current="page" className="font-medium text-foreground">
                {entity.name}
              </li>
            </ol>
          </nav>
        ) : null}
        <CardTitle className="flex flex-wrap items-center gap-2 text-lg">
          <TypeIcon code={code} className="size-5 shrink-0 text-primary" />
          {entity.name}
          {typeName ? <Badge variant="secondary">{typeName}</Badge> : null}
          <Badge variant={statusTone(entity.status)}>{(["active", "suspended", "inactive"] as const).includes(entity.status as "active") ? l(`status.${entity.status as "active"}`) : entity.status}</Badge>
        </CardTitle>
        <CardAction className="flex gap-1.5">
          {canUpdate ? (
            <Link href={`/administration/locations/${encodeURIComponent(entity.id)}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              <PencilIcon /> {t("edit")}
            </Link>
          ) : null}
          {canAdd ? (
            <Link href={`/administration/locations/new?partOf=${encodeURIComponent(entity.id)}`} className={cn(buttonVariants({ size: "sm" }))}>
              <PlusIcon /> {l("tree.addChild")}
            </Link>
          ) : null}
        </CardAction>
      </CardHeader>

      <CardContent className="max-h-[70dvh] min-h-0 space-y-5 overflow-y-auto lg:max-h-none lg:flex-1">
        <section aria-labelledby="inside-heading" className="space-y-2">
          <h3 id="inside-heading" className="text-sm font-medium">
            {t("inside")}
          </h3>
          {children.nodes.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("insideNone")}</p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {children.nodes.map((child) => {
                return (
                  <li key={child.id}>
                    <button
                      type="button"
                      onClick={() => onSelect(child.id)}
                      className="inline-flex items-center gap-1.5 rounded-md border bg-card px-2 py-1 text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                    >
                      <TypeIcon code={child.physicalTypeCode} className="size-3.5 text-primary" />
                      {child.name}
                      {child.physicalTypeCode ? <span className="font-mono text-[10px] uppercase text-muted-foreground">{child.physicalTypeCode}</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <Tabs defaultValue="details">
          <TabsList variant="line" className="w-full justify-start">
            <TabsTrigger value="details">{t("details")}</TabsTrigger>
            <TabsTrigger value="json">{t("fhir")}</TabsTrigger>
          </TabsList>
          <TabsContent value="details" className="@container pt-4">
            <LocationDetails location={entity} />
          </TabsContent>
          <TabsContent value="json" className="h-96 pt-4">
            <FhirJsonBlock json={JSON.stringify(data.fhir, null, 2)} />
          </TabsContent>
        </Tabs>
      </CardContent>
    </>
  );
}
