"use client";

import { useState } from "react";
import { useAction } from "next-safe-action/hooks";
import type { SingleInputActionFn } from "next-safe-action/hooks";
import { PencilIcon, Trash2Icon } from "lucide-react";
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
import { Button, buttonVariants } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { Link, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import type { ActionError } from "@/modules/shared/entities";
import { useErrorText } from "./use-error-text";

export interface EntityRowActionLabels {
  /** Accessible names of the two icon buttons. */
  edit: string;
  delete: string;
  title: string;
  description: string;
  confirm: string;
  deleting: string;
  cancel: string;
  /** Toast after a delete. */
  done: string;
  doneDetail: string;
}

/**
 * Edit link and delete button of one table row, for any resource. Each shows only when allowed (`editHref`
 * is undefined without the update permission, `canDelete` false without the delete permission; the action
 * checks again on the server). Delete asks first and stays open until the server answers; a refusal (for
 * example by the FHIR server) shows as an error toast. `action` takes `{ id }`. Labels are translated by the caller.
 */
export function EntityRowActions<ServerError extends ActionError | undefined, Schema extends z.ZodType<{ id: string }, { id: string }>, ShapedErrors, Data>({
  id,
  editHref,
  canDelete,
  action,
  labels,
}: {
  id: string;
  editHref?: string;
  canDelete: boolean;
  action: SingleInputActionFn<ServerError, Schema, ShapedErrors, Data>;
  labels: EntityRowActionLabels;
}) {
  const text = useErrorText();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const { execute, isPending } = useAction(action, {
    onSuccess: () => {
      setOpen(false);
      toast.add({ type: "success", title: labels.done, description: labels.doneDetail });
      router.refresh();
    },
    onError: ({ error }) => {
      setOpen(false);
      const failure = error.serverError as ActionError | undefined;
      toast.add({ type: "error", title: text.code(failure ?? { code: "NETWORK" }), description: failure?.detail });
    },
  });

  return (
    <div className="flex justify-end gap-1">
      {editHref ? (
        <Link href={editHref} aria-label={labels.edit} className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}>
          <PencilIcon />
        </Link>
      ) : null}
      {canDelete ? (
        <>
          <Button type="button" variant="ghost" size="icon-sm" aria-label={labels.delete} onClick={() => setOpen(true)}>
            <Trash2Icon />
          </Button>
          <AlertDialog open={open} onOpenChange={setOpen}>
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
        </>
      ) : null}
    </div>
  );
}
