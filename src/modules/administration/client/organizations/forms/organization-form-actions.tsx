"use client";

import { Button, buttonVariants } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

/** Submit and cancel buttons under an organization form. */
export function OrganizationFormActions({ isPending, submit, submitting, cancel }: { isPending: boolean; submit: string; submitting: string; cancel: string }) {
  return (
    <div className="flex gap-2">
      <Button type="submit" disabled={isPending}>
        {isPending ? submitting : submit}
      </Button>
      <Link href="/administration/organizations" className={cn(buttonVariants({ variant: "ghost" }))}>
        {cancel}
      </Link>
    </div>
  );
}
