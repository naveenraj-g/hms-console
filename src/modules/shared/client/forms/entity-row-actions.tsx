"use client";

import { useState, type ReactNode } from "react";
import { useAction } from "next-safe-action/hooks";
import type { SingleInputActionFn } from "next-safe-action/hooks";
import { useTranslations } from "next-intl";
import { EyeIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";
import type { z } from "zod";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/ui/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { DependencyDialog, fetchDependencies, type DependencyGuard } from "@/modules/shared/client/hierarchy";
import { QuickViewDrawer } from "@/modules/shared/client/quick-view";
import type { DependencyReport } from "@/modules/shared/entities/hierarchy";
import type { ActionError } from "@/modules/shared/entities";
import { useErrorText } from "./use-error-text";

export interface EntityRowActionLabels {
  /** The delete confirmation. */
  title: string;
  description: string;
  confirm: string;
  deleting: string;
  cancel: string;
  /** Toast after a delete. */
  done: string;
  doneDetail: string;
}

/** What the quick-view drawer needs from the resource: where to read the record, and how to lay it out. */
export interface EntityQuickView<TEntity> {
  /** GET route that returns `{ entity, fhir }`, e.g. `/api/administration/locations/12`. */
  endpoint: string;
  /** FHIR reference shown under the title, e.g. `Location/12`. */
  reference: string;
  /** The "Details" tab. */
  render: (entity: TEntity) => ReactNode;
}

/**
 * The actions of one table row, for any resource, behind a "⋯" menu: Quick view (a side drawer with the record and
 * its FHIR JSON), Edit (a link) and Delete (asks first). Each shows only when allowed (`editHref` is undefined
 * without the update permission, `canDelete` is false without the delete permission, `quickView` is left out
 * where there is none; the actions check again on the server). Delete stays open until the server answers; a
 * refusal (for example by the FHIR server) is an error toast. `action` takes `{ id }`. `name` is the row's name,
 * for the menu's accessible label and the drawer's title. Texts of the dialog are translated by the caller.
 */
export function EntityRowActions<
  TEntity,
  ServerError extends ActionError | undefined,
  Schema extends z.ZodType<{ id: string }, { id: string }>,
  ShapedErrors,
  Data,
>({
  id,
  name,
  editHref,
  canDelete,
  action,
  labels,
  quickView,
  extraItems,
  onDeleted,
  dependencies,
}: {
  id: string;
  name: string;
  editHref?: string;
  canDelete: boolean;
  action: SingleInputActionFn<ServerError, Schema, ShapedErrors, Data>;
  labels: EntityRowActionLabels;
  quickView?: EntityQuickView<TEntity>;
  /** More menu items (for example "Add inside"), shown after Edit. */
  extraItems?: ReactNode;
  /** Runs after a delete, instead of refreshing the page: for a list that does not come from the page (a tree). */
  onDeleted?: () => void;
  /** When given, Delete first asks what still depends on the record and, if anything does, explains instead of asking to confirm. */
  dependencies?: DependencyGuard;
}) {
  const t = useTranslations("fhirForm.rowActions");
  const text = useErrorText();
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [blockers, setBlockers] = useState<DependencyReport | null>(null);

  /** Delete asks first what depends on the record; the server checks again when the delete runs, so a failed check is not fatal. */
  async function startDelete() {
    if (!dependencies) return setConfirmOpen(true);
    setChecking(true);
    try {
      const report = await fetchDependencies(dependencies.endpoint, "delete");
      if (report.groups.length > 0) setBlockers(report);
      else setConfirmOpen(true);
    } catch {
      setConfirmOpen(true);
    } finally {
      setChecking(false);
    }
  }

  const { execute, isPending } = useAction(action, {
    onSuccess: () => {
      setConfirmOpen(false);
      toast.add({ type: "success", title: labels.done, description: labels.doneDetail });
      if (onDeleted) onDeleted();
      else router.refresh();
    },
    onError: ({ error }) => {
      setConfirmOpen(false);
      const failure = error.serverError as ActionError | undefined;
      toast.add({ type: "error", title: text.code(failure ?? { code: "NETWORK" }), description: failure?.detail });
    },
  });

  if (!quickView && !editHref && !canDelete && !extraItems) return null;

  return (
    <div className="flex justify-end">
      <DropdownMenu>
        <DropdownMenuTrigger render={<Button type="button" variant="ghost" size="icon-sm" aria-label={t("menu", { name })} />}>
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-44">
          {quickView ? (
            <DropdownMenuItem onClick={() => setViewOpen(true)}>
              <EyeIcon /> {t("quickView")}
            </DropdownMenuItem>
          ) : null}
          {editHref ? (
            <DropdownMenuItem render={<Link href={editHref} />}>
              <PencilIcon /> {t("edit")}
            </DropdownMenuItem>
          ) : null}
          {extraItems}
          {canDelete ? (
            <>
              {quickView || editHref || extraItems ? <DropdownMenuSeparator /> : null}
              <DropdownMenuItem variant="destructive" disabled={checking} onClick={() => void startDelete()}>
                <Trash2Icon /> {t("delete")}
              </DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* The drawer and the dialog live outside the menu, which unmounts its items when it closes. */}
      {quickView ? <QuickViewDrawer open={viewOpen} onOpenChange={setViewOpen} endpoint={quickView.endpoint} title={name} reference={quickView.reference} render={quickView.render} /> : null}
      {dependencies ? <DependencyDialog open={blockers !== null} onOpenChange={(open) => !open && setBlockers(null)} guard={dependencies} report={blockers} /> : null}
      {canDelete ? (
        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{labels.title}</AlertDialogTitle>
              <AlertDialogDescription>{labels.description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isPending}>{labels.cancel}</AlertDialogCancel>
              {/* A plain button, not the dialog's own action: the dialog must stay open until the server answers. */}
              <Button type="button" variant="destructive" disabled={isPending} onClick={() => execute({ id } as never)}>
                {isPending ? labels.deleting : labels.confirm}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : null}
    </div>
  );
}
