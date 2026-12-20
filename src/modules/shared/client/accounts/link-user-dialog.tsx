"use client";

import { useCallback, useEffect, useState } from "react";
import { useAction, type SingleInputActionFn } from "next-safe-action/hooks";
import { useTranslations } from "next-intl";
import type { z } from "zod";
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
import { roleLabel, type MemberChoice, type OrgMember, type UserAccount } from "@/modules/shared/entities/accounts";
import type { LinkUserSchema, UnlinkUserSchema } from "@/modules/shared/entities/fhir";

/** The record's own link and unlink actions, passed down from the page. */
export interface AccountActions {
  link: SingleInputActionFn<ActionError | undefined, z.ZodType<z.output<typeof LinkUserSchema>, z.input<typeof LinkUserSchema>>, unknown, unknown>;
  unlink: SingleInputActionFn<ActionError | undefined, z.ZodType<z.output<typeof UnlinkUserSchema>, z.input<typeof UnlinkUserSchema>>, unknown, unknown>;
}

/** What differs between the kinds of record that can be linked; already translated by the caller. */
export interface LinkUserTexts {
  title: string;
  description: string;
  /** Accessible name of the list of people. */
  choose: string;
  /** Shown when nobody can be linked at all. */
  empty: string;
}

interface PickerProps {
  id: string;
  name: string;
  /** GET route that returns a `UserAccount`. */
  endpoint: string;
  texts: LinkUserTexts;
  actions: AccountActions;
  /** A warning about the chosen person, or null. */
  warn?: (member: MemberChoice) => string | null;
}

/** Everything inside the dialog. It is mounted only while open, so every visit reads fresh data. */
function AccountPicker({ id, name, endpoint, texts, actions, warn, onClose }: PickerProps & { onClose: () => void }) {
  const t = useTranslations("userLink");
  const text = useErrorText();
  const [result, setResult] = useState<{ key: string; account: UserAccount } | null>(null);
  const [failure, setFailure] = useState<ActionError | null>(null);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");
  const [role, setRole] = useState("");
  const [choice, setChoice] = useState<MemberChoice | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);

  // Bumping it reads again (after an unlink, or to retry).
  const [version, setVersion] = useState(0);
  const reload = () => {
    setFailure(null);
    setVersion((value) => value + 1);
  };

  // The server searches, so typing is collected for a moment first.
  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  /** What the list on screen should answer to. */
  const key = new URLSearchParams({ ...(term && { q: term }), ...(role && { role }) }).toString();
  const account = result?.account ?? null;
  const searching = result !== null && result.key !== `${key}#${version}`;

  const read = useCallback(
    async (query: string, signal?: AbortSignal) => {
      const response = await fetch(`${endpoint}?${query}`, { cache: "no-store", signal });
      const body = (await response.json()) as unknown;
      if (!response.ok) throw body as ActionError;
      return body as UserAccount;
    },
    [endpoint],
  );
  const failureOf = (error: unknown): ActionError => (error && typeof error === "object" && "code" in error ? (error as ActionError) : { code: "NETWORK" });

  useEffect(() => {
    const controller = new AbortController();
    read(key, controller.signal)
      .then((next) => {
        setResult({ key: `${key}#${version}`, account: next });
        setFailure(null);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setFailure(failureOf(error));
      });
    return () => controller.abort();
  }, [read, key, version]);

  const loadMore = async () => {
    if (!result) return;
    setLoadingMore(true);
    try {
      const next = await read(`${key}&offset=${result.account.choices.length}`);
      // Dropped if the search or role changed while it was on its way.
      setResult((current) => (current === result ? { key: result.key, account: { ...next, choices: [...result.account.choices, ...next.choices] } } : current));
    } catch (error) {
      setFailure(failureOf(error));
    } finally {
      setLoadingMore(false);
    }
  };

  const failed = ({ error }: { error: { serverError?: unknown } }) => {
    const reason = (error.serverError as ActionError | undefined) ?? { code: "NETWORK" as const };
    toast.add({ type: "error", title: text.code(reason), description: reason.detail });
  };
  const linking = useAction(actions.link, {
    onSuccess: () => {
      toast.add({ type: "success", title: t("linkedToast"), description: t("linkedToastDetail", { person: choice?.name ?? "", name }) });
      onClose();
    },
    onError: failed,
  });
  const unlinking = useAction(actions.unlink, {
    onSuccess: () => {
      toast.add({ type: "success", title: t("unlinkedToast"), description: name });
      setChoice(null);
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

  const { linked, choices, total, roles } = account;
  const warning = choice ? warn?.(choice) : null;
  const currentName = linked?.member?.name ?? t("formerMember");

  return (
    <>
      {/* The middle scrolls (a fieldset cannot clip its own content); the footer below stays put. */}
      <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1">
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

        <fieldset className={cn("min-h-24 min-w-0 shrink-0 rounded-lg border transition-opacity", searching && "opacity-60")} disabled={busy} aria-busy={searching}>
          <legend className="sr-only">{texts.choose}</legend>
          {choices.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">{term || role ? t("noMatch") : texts.empty}</p>
          ) : (
            <ul className="divide-y">
              {choices.map((member) => (
                <li key={member.userId}>
                  <Choice member={member} current={linked?.userId === member.userId} selected={choice?.userId === member.userId} onSelect={() => setChoice(member)} />
                </li>
              ))}
            </ul>
          )}
          {choices.length < total ? (
            <div className="flex flex-col items-center gap-1 border-t p-2">
              <Button type="button" variant="ghost" size="sm" disabled={loadingMore || searching} onClick={loadMore}>
                {loadingMore ? t("loadingMore") : t("loadMore")}
              </Button>
              <p className="text-xs text-muted-foreground">{t("shown", { shown: choices.length, total })}</p>
            </div>
          ) : null}
        </fieldset>
      </div>

      <DialogFooter className="shrink-0 items-center sm:justify-between">
        <p aria-live="polite" className="text-xs text-muted-foreground">
          {choice ? (linked ? t("willReplace", { person: choice.name, current: currentName }) : t("willLink", { person: choice.name })) : t("pick")}
          {warning ? <span className="mt-0.5 block text-foreground">{warning}</span> : null}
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

function Person({ member, fallback }: { member: OrgMember | null; fallback: string }) {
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
function Choice({ member, current, selected, onSelect }: { member: MemberChoice; current: boolean; selected: boolean; onSelect: () => void }) {
  const t = useTranslations("userLink");
  const unavailable = current || Boolean(member.linkedTo);
  return (
    <label
      className={cn(
        "flex items-center gap-3 px-3 py-2 has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-inset",
        unavailable ? "cursor-default opacity-60" : "cursor-pointer hover:bg-muted/60",
        selected && "bg-primary/10 hover:bg-primary/10",
      )}
    >
      <input type="radio" name="member" className="sr-only" checked={selected} disabled={unavailable} onChange={onSelect} />
      <Person member={member} fallback={member.name} />
      <span className="ms-auto flex shrink-0 flex-col items-end gap-1">
        {current ? <Badge variant="success">{t("linkedNow")}</Badge> : member.roles.map((value) => <Badge key={value} variant="secondary">{roleLabel(value)}</Badge>)}
        {member.linkedTo ? <span className="text-xs text-muted-foreground">{t("linkedElsewhere", { name: member.linkedTo })}</span> : null}
      </span>
      <CheckIcon className={cn("size-4 shrink-0 text-primary", !selected && "invisible")} aria-hidden="true" />
    </label>
  );
}

/** Links one record to a sign-in, so that person sees their own data. */
export function LinkUserDialog({ open, onOpenChange, ...picker }: PickerProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Header on top, buttons at the bottom, and the part between them scrolls, so the buttons are always in view. */}
      <DialogContent className="flex max-h-[90dvh] flex-col overflow-hidden sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{picker.texts.title}</DialogTitle>
          <DialogDescription>{picker.texts.description}</DialogDescription>
        </DialogHeader>
        {open ? <AccountPicker {...picker} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}
