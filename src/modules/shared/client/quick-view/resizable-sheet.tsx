"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

/**
 * The drawer's width is a SHARE of the screen (half by default), not a number of pixels, and CSS turns it into a
 * width every time the window changes. So moving the window to a smaller monitor, or shrinking it, resizes the
 * drawer with it, instead of leaving it as wide as it was on the big screen and covering the whole page.
 */
const DEFAULT_SHARE = 0.5;
const MIN_SHARE = 0.2;
/** Never wider than this share of the screen, so a strip of the page is always left to click on. */
const MAX_SHARE = 0.95;
/** Narrower than this a drawer is hard to read, however small the share (a phone gets the widest it can). */
const MIN_PIXELS = 380;
const KEY_STEP = 0.03;
const STORAGE_KEY = "hms-quick-view-share";

const clamp = (share: number) => Math.min(Math.max(share, MIN_SHARE), MAX_SHARE);

/** The share chosen last time (kept on this device), or half. Only read in the browser. */
function storedShare() {
  if (typeof window === "undefined") return DEFAULT_SHARE;
  try {
    const value = Number(window.localStorage.getItem(STORAGE_KEY));
    return value > 0 ? clamp(value) : DEFAULT_SHARE;
  } catch {
    return DEFAULT_SHARE;
  }
}

/**
 * A drawer from the right whose width you change by dragging its left edge (or with the arrow keys when the edge
 * has focus). The width is remembered on this device as a share of the screen. `resizeLabel` is the translated
 * name of the handle.
 */
export function ResizableSheet({
  open,
  onOpenChange,
  title,
  description,
  resizeLabel,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  resizeLabel: string;
  children: ReactNode;
}) {
  // The share is only drawn inside the drawer, which does not exist on the server, so reading the device here is safe.
  const [share, setShare] = useState(storedShare);
  const dragging = useRef(false);

  const remember = (next: number) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(next));
    } catch {
      // Private mode or a full store: the width just is not remembered.
    }
  };
  const change = (next: number) => {
    const value = clamp(next);
    setShare(value);
    return value;
  };
  // The drawer sits against the right edge, so its share is the distance from the pointer to that edge, over the screen width.
  const shareAt = (clientX: number) => (window.innerWidth - clientX) / window.innerWidth;

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = true;
  }
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (dragging.current) change(shareAt(event.clientX));
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!dragging.current) return;
    dragging.current = false;
    event.currentTarget.releasePointerCapture(event.pointerId);
    remember(clamp(shareAt(event.clientX)));
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target =
      event.key === "ArrowLeft" ? share + KEY_STEP : event.key === "ArrowRight" ? share - KEY_STEP : event.key === "Home" ? MIN_SHARE : event.key === "End" ? MAX_SHARE : event.key === "Enter" ? DEFAULT_SHARE : undefined;
    if (target === undefined) return;
    event.preventDefault();
    remember(change(target));
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {/* Share of the screen, but not under MIN_PIXELS and never over MAX_SHARE: the browser works it out on every resize. */}
      <SheetContent style={{ width: `min(${MAX_SHARE * 100}vw, max(${MIN_PIXELS}px, ${share * 100}vw))` }} className="gap-0 p-0 data-[side=right]:sm:max-w-none">
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={resizeLabel}
          aria-valuemin={MIN_SHARE * 100}
          aria-valuemax={MAX_SHARE * 100}
          aria-valuenow={Math.round(share * 100)}
          aria-valuetext={`${Math.round(share * 100)}%`}
          tabIndex={0}
          className="absolute inset-y-0 left-0 z-10 w-1.5 cursor-col-resize touch-none transition-colors hover:bg-primary/30 focus-visible:bg-primary/40 focus-visible:outline-none active:bg-primary/40"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onKeyDown={onKeyDown}
        />
        <SheetHeader className="border-b p-4 pe-12">
          <SheetTitle>{title}</SheetTitle>
          {description ? <SheetDescription className="font-mono text-xs">{description}</SheetDescription> : null}
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </SheetContent>
    </Sheet>
  );
}
