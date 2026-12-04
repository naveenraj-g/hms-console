"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const MIN_WIDTH = 380;
const DEFAULT_WIDTH = 640;
const KEY_STEP = 32;
const STORAGE_KEY = "hms-quick-view-width";

const maxWidth = () => Math.floor(window.innerWidth * 0.95);
const clamp = (width: number) => Math.min(Math.max(width, MIN_WIDTH), maxWidth());

/** The width chosen last time (kept on this device), or the default. Only read in the browser. */
function storedWidth() {
  if (typeof window === "undefined") return DEFAULT_WIDTH;
  try {
    const value = Number(window.localStorage.getItem(STORAGE_KEY));
    return value >= MIN_WIDTH ? clamp(value) : DEFAULT_WIDTH;
  } catch {
    return DEFAULT_WIDTH;
  }
}

/**
 * A drawer from the right whose width you change by dragging its left edge (or with the arrow keys when the
 * edge has focus). The width is remembered on this device. `resizeLabel` is the translated name of the handle.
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
  // The width is only drawn inside the drawer, which does not exist on the server, so reading the device here is safe.
  const [width, setWidth] = useState(storedWidth);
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
    setWidth(value);
    return value;
  };

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragging.current = true;
  }
  // The drawer sits against the right edge, so its width is the distance from the pointer to that edge.
  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (dragging.current) change(window.innerWidth - event.clientX);
  }
  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (!dragging.current) return;
    dragging.current = false;
    event.currentTarget.releasePointerCapture(event.pointerId);
    remember(clamp(window.innerWidth - event.clientX));
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const target =
      event.key === "ArrowLeft" ? width + KEY_STEP : event.key === "ArrowRight" ? width - KEY_STEP : event.key === "Home" ? MIN_WIDTH : event.key === "End" ? maxWidth() : undefined;
    if (target === undefined) return;
    event.preventDefault();
    remember(change(target));
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent style={{ width }} className="gap-0 p-0 data-[side=right]:sm:max-w-none">
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label={resizeLabel}
          aria-valuemin={MIN_WIDTH}
          aria-valuenow={width}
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
