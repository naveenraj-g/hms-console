"use client";

import { useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { useTranslations } from "next-intl";
import { PencilIcon, Trash2Icon } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useErrorText } from "@/modules/shared/client/forms";
import type { ActionError } from "@/modules/shared/entities";
import type { OrganizationRow } from "../../../entities/organization";
import type { deleteOrganizationAction } from "../../../server/actions/delete-organization.action";

export interface OrganizationRowPermissions {
  canUpdate: boolean;
  canDelete: boolean;
}

/** Edit link and delete button of one table row; each shows only when the user has the permission (the action checks again). */
export function OrganizationRowActions({
  row,
  canUpdate,
  canDelete,
  deleteAction,
}: { row: OrganizationRow; deleteAction: typeof deleteOrganizationAction } & OrganizationRowPermissions) {
  const t = useTranslations("administration.organizations");
  const text = useErrorText();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const { execute, isPending } = useAction(deleteAction, {
    onSuccess: () => {
      setOpen(false);
      toast.add({ type: "success", title: t("delete.done"), description: t("delete.doneDetail", { name: row.name }) });
      router.refresh();
    },
    onError: ({ error }) => {
      setOpen(false);
      const failure = error.serverError as ActionError | undefined;
      toast.add({ type: "error", title: failure ? text.code(failure) : text.code({ code: "NETWORK" }), description: failure?.detail });
    },
  });

  return (
    <div className="flex justify-end gap-1">
      {canUpdate ? (
        <Link href={`/administration/organizations/${row.id}`} aria-label={t("actions.edit", { name: row.name })} className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}>
          <PencilIcon />
        </Link>
      ) : null}
      {canDelete ? (
        <>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={t("actions.delete", { name: row.name })} onClick={() => setOpen(true)}>
            <Trash2Icon />
          </Button>
          <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("delete.title")}</AlertDialogTitle>
                <AlertDialogDescription>{t("delete.description", { name: row.name })}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isPending}>{t("delete.cancel")}</AlertDialogCancel>
                {/* A plain button, not the dialog's own action: the dialog must stay open until the server answers. */}
                <Button type="button" variant="destructive" disabled={isPending} onClick={() => execute({ id: row.id })}>
                  {isPending ? t("delete.deleting") : t("delete.confirm")}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}
    </div>
  );
}
