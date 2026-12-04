"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Submit and cancel buttons under a form. `cancelHref` is where Cancel goes (usually the list). */
export function FormActions({
  isPending,
  submit,
  submitting,
  cancel,
  cancelHref,
}: {
  isPending: boolean;
  submit: string;
  submitting: string;
  cancel: string;
  cancelHref: string;
}) {
  return (
    <div className="flex gap-2">
      <Button type="submit" disabled={isPending}>
        {isPending ? submitting : submit}
      </Button>
      <Link href={cancelHref} className={cn(buttonVariants({ variant: "ghost" }))}>
        {cancel}
      </Link>
    </div>
  );
}
