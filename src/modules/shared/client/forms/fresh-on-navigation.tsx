"use client";

import { Fragment, type ReactNode } from "react";
import { useRouter } from "@/i18n/navigation";

/**
 * Gives a create or edit form a fresh start every time the user navigates to it. With Cache Components, Next.js does not
 * unmount a page you leave: it hides it and keeps its React state, so coming back to "new" would show the abandoned draft
 * (and the old "part of", whatever the address says), and opening a record again would show its values from before the last
 * save. The router's `bfcacheId` changes on every fresh push (a link click, `router.push`) and stays the same for the browser's
 * Back and Forward, so a draft is still there after Back but never after a new visit. `resetKey` also starts over when the
 * thing the form is for changes within the same page (for example the parent chosen in the address).
 */
export function FreshOnNavigation({ resetKey, children }: { resetKey?: string; children: ReactNode }) {
  const { bfcacheId } = useRouter();
  return <Fragment key={`${bfcacheId}|${resetKey ?? ""}`}>{children}</Fragment>;
}
