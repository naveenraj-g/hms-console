"use client";

import { useEffect, useState } from "react";
import { useAction } from "next-safe-action/hooks";
import { useTranslations } from "next-intl";
import { CheckIcon, SearchIcon, UnlinkIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";
import { useErrorText } from "@/modules/shared/client/forms";
import type { ActionError } from "@/modules/shared/entities";
import { roleLabel, type PractitionerAccount, type StaffChoice, type StaffMember } from "../../../entities/practitioner-account";
import type { linkPractitionerUserAction, unlinkPractitionerUserAction } from "../../../server/actions/practitioners";

export interface AccountActions {
  link: typeof linkPractitionerUserAction;
  unlink: typeof unlinkPractitionerUserAction;
}

/** Everything inside the dialog. It is mounted only while open, so every visit reads fresh data. */
function AccountPicker({ id, name, actions, onClose }: { id: string; name: string; actions: AccountActions; onClose: () => void }) {
  const t = useTranslations("administration.practitioners.account");
  const text = useErrorText();
  const [account, setAccount] = useState<PractitionerAccount | null>(null);
  const [failure, setFailure] = useState<ActionError | null>(null);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [selected, setSelected] = useState("");

  // Bumping it reads again (after an unlink, or to retry).
  const [version, setVersion] = useState(0);
  const reload = () => {
    setFailure(null);
    setVersion((value) => value + 1);
  };

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/administration/practitioners/${encodeURIComponent(id)}/user`, { cache: "no-store", signal: controller.signal })
      .then(async (response) => ({ ok: response.ok, body: (await response.json()) as unknown }))
      .then(({ ok, body }) => (ok ? setAccount(body as PractitionerAccount) : setFailure(body as ActionError)))
      .catch(() => {
        if (!controller.signal.aborted) setFailure({ code: "NETWORK" });
      });
    return () => controller.abort();
  }, [id, version]);

  const failed = ({ error }: { error: { serverError?: unknown } }) => {
    const reason = (error.serverError as ActionError | undefined) ?? { code: "NETWORK" as const };
    toast.add({ type: "error", title: text.code(reason), description: reason.detail });
  };
  const linking = useAction(actions.link, {
    onSuccess: () => {
      const person = account?.staff.find((item) => item.userId === selected);
      toast.add({ type: "success", title: t("linkedToast"), description: t("linkedToastDetail", { person: person?.name ?? "", name }) });
      onClose();
    },
    onError: failed,
  });
  const unlinking = useAction(actions.unlink, {
    onSuccess: () => {
      toast.add({ type: "success", title: t("unlinkedToast"), description: name });
      setSelected("");
      reload();
    },
    onError: failed,
  });
  const busy = linking.isPending || unlinking.isPending;

  if (failure) {
    return (
      <div role="alert" className="flex flex-col items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
        <p className="text-sm font-medium">{text.code(failure)}</p>
        {failure.detail ? <p className="text-sm text-muted-foreground">{failure.detail}</p> : null}
        <Button type="button" variant="outline" size="sm" onClick={reload}>
          {t("retry")}
        </Button>
      </div>
    );
  }
  if (!account) {
    return (
      <div role="status" aria-label={t("loading")} className="flex flex-col gap-3">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-52 w-full" />
      </div>
    );
  }

  const { linked, staff } = account;
  const roles = [...new Set(staff.flatMap((member) => member.roles))].sort();
  const needle = search.trim().toLowerCase();
  const shown = staff.filter((member) => (!role || member.roles.includes(role)) && (!needle || `${member.name} ${member.email}`.toLowerCase().includes(needle)));
  const choice = staff.find((member) => member.userId === selected);
  // The Practitioner app opens with an IAM role, which linking does not give.
  const needsRole = choice && !choice.roles.some((value) => value.startsWith("practitioner"));
  const currentName = linked?.member?.name ?? t("formerMember");

  return (
    <>
      <div className="flex min-h-0 flex-col gap-4">
        <section aria-label={t("current")} className={cn("flex items-center gap-3 rounded-lg border p-3", linked ? "bg-primary/5" : "border-dashed")}>
          {linked ? (
            <>
              <Person member={linked.member} fallback={currentName} />
              <Button type="button" variant="outline" size="sm" className="ms-auto shrink-0" disabled={busy} onClick={() => unlinking.execute({ id })}>
                <UnlinkIcon aria-hidden="true" />
                {unlinking.isPending ? t("unlinking") : t("unlink")}
              </Button>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">{t("none")}</p>
          )}
        </section>

        <div className="relative">
          <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input type="search" autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t("search")} aria-label={t("search")} className="ps-8" />
        </div>

        {roles.length > 1 ? (
          <div role="group" aria-label={t("roles")} className="flex flex-wrap gap-1.5">
            {["", ...roles].map((value) => (
              <Button key={value} type="button" size="xs" variant={role === value ? "default" : "outline"} aria-pressed={role === value} onClick={() => setRole(value)}>
                {value ? roleLabel(value) : t("allRoles")}
              </Button>
            ))}
          </div>
        ) : null}

        <fieldset className="min-h-24 overflow-y-auto rounded-lg border" disabled={busy}>
          <legend className="sr-only">{t("choose")}</legend>
          {shown.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">{staff.length === 0 ? t("noStaff") : t("noMatch")}</p>
          ) : (
            <ul className="divide-y">
              {shown.map((member) => (
                <li key={member.userId}>
                  <Choice member={member} current={linked?.userId === member.userId} selected={selected === member.userId} onSelect={() => setSelected(member.userId)} />
                </li>
              ))}
            </ul>
          )}
        </fieldset>
      </div>

      <DialogFooter className="items-center sm:justify-between">
        <p aria-live="polite" className="text-xs text-muted-foreground">
          {choice ? (linked ? t("willReplace", { person: choice.name, current: currentName }) : t("willLink", { person: choice.name })) : t("pick")}
          {needsRole ? <span className="mt-0.5 block text-foreground">{t("needsRole")}</span> : null}
        </p>
        <div className="flex shrink-0 gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
            {t("close")}
          </Button>
          <Button type="button" disabled={!choice || busy} onClick={() => choice && linking.execute({ id, userId: choice.userId })}>
            {linking.isPending ? t("linking") : t("link")}
          </Button>
        </div>
      </DialogFooter>
    </>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();

function Person({ member, fallback }: { member: StaffMember | null; fallback: string }) {
  const name = member?.name ?? fallback;
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Avatar className="size-9 shrink-0">
        <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{initials(name)}</AvatarFallback>
      </Avatar>
      <span className="flex min-w-0 flex-col text-start">
        <span className="truncate text-sm font-medium">{name}</span>
        {member ? <span className="truncate text-xs text-muted-foreground">{member.email}</span> : null}
      </span>
    </span>
  );
}

/** One person in the list: a real radio button, so the arrow keys and screen readers work. */
function Choice({ member, current, selected, onSelect }: { member: StaffChoice; current: boolean; selected: boolean; onSelect: () => void }) {
  const t = useTranslations("administration.practitioners.account");
  const unavailable = current || Boolean(member.linkedTo);
  return (
    <label
      className={cn(
        "flex items-center gap-3 px-3 py-2 has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-inset",
        unavailable ? "cursor-default opacity-60" : "cursor-pointer hover:bg-muted/60",
        selected && "bg-primary/10 hover:bg-primary/10",
      )}
    >
      <input type="radio" name="staff" className="sr-only" checked={selected} disabled={unavailable} onChange={onSelect} />
      <Person member={member} fallback={member.name} />
      <span className="ms-auto flex shrink-0 flex-col items-end gap-1">
        {current ? <Badge variant="success">{t("linkedNow")}</Badge> : member.roles.map((value) => <Badge key={value} variant="secondary">{roleLabel(value)}</Badge>)}
        {member.linkedTo ? <span className="text-xs text-muted-foreground">{t("linkedElsewhere", { name: member.linkedTo })}</span> : null}
      </span>
      <CheckIcon className={cn("size-4 shrink-0 text-primary", !selected && "invisible")} aria-hidden="true" />
    </label>
  );
}

/** Links one practitioner to a sign-in, so that person sees their own appointments. */
export function LinkUserDialog({ id, name, open, onOpenChange, actions }: { id: string; name: string; open: boolean; onOpenChange: (open: boolean) => void; actions: AccountActions }) {
  const t = useTranslations("administration.practitioners.account");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] flex-col sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("title", { name })}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>
        {open ? <AccountPicker id={id} name={name} actions={actions} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}
