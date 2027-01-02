"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ERASER_RADIUS, GROW_EDGE, MARKER_WIDTH_FACTOR, PAGE_HEIGHT, PAGE_WIDTH, strokeIsNear, type Letterhead, type PageLayout, type PaperKey, type Point, type Stroke, type Tool } from "../../entities/handwriting";
import { paintPage, paintStrokes } from "./paint";

/** After a pen touches the page, finger touches are ignored for this long: the resting palm must not draw. */
const PALM_GUARD_MS = 1500;
/** Space kept around the sheet, in screen pixels. */
const MARGIN = 12;
/** Room kept under the sheet for its buttons (Add page...), so a single page still fits whole. */
const BELOW_SPACE = 52;

type Gesture =
  | { pointerId: number; kind: "stroke"; stroke: Stroke }
  | { pointerId: number; kind: "erase"; remaining: Stroke[] }
  /** One pointer dragging the page around (the Move tool, or a finger while "Pen only" is on). */
  | { pointerId: number; kind: "pan"; x: number; y: number };

/**
 * One sheet of paper that takes writing from a stylus, a finger or a mouse (Pointer Events, so all three work the same way).
 *
 * The sheet is as large as the writing area allows and keeps the page's shape. Zoomed in, the area scrolls; a page is moved with the Move tool,
 * with two fingers, or with one finger while "Pen only" is on. Strokes are stored in page units, so the size on screen never
 * changes what was written. Committed strokes and paper are painted on one canvas and the stroke being written on another, so a
 * long page does not repaint while the pen moves.
 *
 * `onChange` is called once per finished stroke, or once per erase gesture, with the whole page.
 */
export function WritingSurface({
  strokes,
  onChange,
  height,
  paper,
  letterhead,
  layout,
  onNearEnd,
  pageLabel,
  below,
  zoom,
  tool,
  color,
  size,
  steady,
  penOnly,
  label,
}: {
  strokes: Stroke[];
  onChange: (next: Stroke[]) => void;
  /** The page height in page units (the width is `PAGE_WIDTH`). */
  height: number;
  paper: PaperKey;
  /** The clinic's heading printed at the top, or null for none. */
  letterhead: Letterhead | null;
  layout: PageLayout;
  /** A stroke ended close to the bottom (the pad makes a long page longer). */
  onNearEnd?: () => void;
  /** The name of page `number`, printed at the page breaks of the "pages" layout (on screen only, not in the picture). */
  pageLabel: (number: number) => string;
  /** What sits under the sheet (Add page, Make longer...). */
  below?: ReactNode;
  /** 1 fits the whole page in the area; more zooms in. */
  zoom: number;
  tool: Tool;
  color: string;
  /** Pen width in page units. */
  size: number;
  /** A steady line, whatever the pen's pressure. */
  steady: boolean;
  /** Finger touches move the page instead of writing (a stylus and a mouse still write). */
  penOnly: boolean;
  label: string;
}) {
  const areaRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const liveRef = useRef<HTMLCanvasElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const lastPenAt = useRef(0);
  /** The fingers on the glass, and where the middle of two of them was last. */
  const touches = useRef(new Map<number, { x: number; y: number }>());
  const twoFingers = useRef<{ x: number; y: number } | null>(null);
  const [area, setArea] = useState({ width: 0, height: 0 });

  // The area the sheet may use.
  useEffect(() => {
    const element = areaRef.current;
    if (!element) return;
    const measure = () => setArea({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // The sheet as large as the area allows (zoom 1), times the zoom.
  let box = { width: 0, height: 0 };
  if (area.width > 0 && area.height > 0) {
    const fit = Math.min((area.width - MARGIN * 2) / PAGE_WIDTH, (area.height - MARGIN * 2 - (below ? BELOW_SPACE : 0)) / PAGE_HEIGHT);
    box = { width: Math.floor(PAGE_WIDTH * fit * zoom), height: Math.floor(height * fit * zoom) };
  }

  // Size the canvases for the screen's sharpness, and paint the page (again) whenever it or the size changes.
  useEffect(() => {
    const base = baseRef.current;
    const live = liveRef.current;
    if (!base || !live || box.width === 0) return;
    const ratio = window.devicePixelRatio || 1;
    // A canvas has a size limit (and a long document a large area); beyond it the page is painted a little less sharp instead of not at all.
    const sharpness = Math.min(ratio, 8192 / Math.max(box.width, box.height), Math.sqrt(16_000_000 / (box.width * box.height)));
    for (const canvas of [base, live]) {
      canvas.width = Math.round(box.width * sharpness);
      canvas.height = Math.round(box.height * sharpness);
    }
    paintPage(base, paper, height, strokes, letterhead, layout);
  }, [box.width, box.height, height, paper, letterhead, layout, strokes]);

  /** A point of the page from a pointer event. */
  const pointOf = (event: { clientX: number; clientY: number; pressure: number; pointerType: string }, target: HTMLCanvasElement): Point => {
    const rect = target.getBoundingClientRect();
    const pressure = event.pointerType === "pen" ? event.pressure || 0.5 : 0.5;
    return [((event.clientX - rect.left) / rect.width) * PAGE_WIDTH, ((event.clientY - rect.top) / rect.height) * height, pressure];
  };

  const paintLive = (stroke: Stroke | null) => {
    const live = liveRef.current;
    const context = live?.getContext("2d");
    if (!live || !context) return;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, live.width, live.height);
    if (!stroke) return;
    context.setTransform(live.width / PAGE_WIDTH, 0, 0, live.height / height, 0, 0);
    paintStrokes(context, [stroke]);
  };

  /** Repaints the committed canvas with what is left of the page while the eraser moves. */
  const paintBase = (page: Stroke[]) => {
    const base = baseRef.current;
    if (base) paintPage(base, paper, height, page, letterhead, layout);
  };

  const erase = (active: Extract<Gesture, { kind: "erase" }>, points: Point[]) => {
    const left = active.remaining.filter((stroke) => !points.some(([x, y]) => strokeIsNear(stroke, x, y, ERASER_RADIUS)));
    if (left.length !== active.remaining.length) {
      active.remaining = left;
      paintBase(left);
    }
  };

  const scrollBy = (dx: number, dy: number) => {
    const element = areaRef.current;
    if (!element) return;
    element.scrollLeft += dx;
    element.scrollTop += dy;
  };

  const centre = () => {
    const points = [...touches.current.values()];
    return { x: points.reduce((sum, item) => sum + item.x, 0) / points.length, y: points.reduce((sum, item) => sum + item.y, 0) / points.length };
  };

  /** Stops whatever is being written or erased and puts the page back as it was (a second finger has landed). */
  const cancelGesture = () => {
    if (!gesture.current) return;
    gesture.current = null;
    paintLive(null);
    paintBase(strokes);
  };

  const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    const now = performance.now();
    if (event.pointerType === "pen") lastPenAt.current = now;
    if (event.pointerType === "touch") {
      touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      event.currentTarget.setPointerCapture(event.pointerId);
      // A second finger: stop writing, and move the page with the two.
      if (touches.current.size >= 2) {
        cancelGesture();
        twoFingers.current = centre();
        event.preventDefault();
        return;
      }
    }
    if (gesture.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    if (event.pointerType !== "touch") event.currentTarget.setPointerCapture(event.pointerId);

    // A finger moves the page when only the pen should write, and while a pen is in use (the palm resting on the glass, which must not draw).
    const fingerMoves = event.pointerType === "touch" && (penOnly || now - lastPenAt.current < PALM_GUARD_MS);
    if (tool === "move" || fingerMoves) {
      gesture.current = { pointerId: event.pointerId, kind: "pan", x: event.clientX, y: event.clientY };
      return;
    }

    const point = pointOf(event, event.currentTarget);
    // The eraser tool, or the pen's own eraser button or end.
    if (tool === "eraser" || (event.buttons & 32) !== 0) {
      const active: Extract<Gesture, { kind: "erase" }> = { pointerId: event.pointerId, kind: "erase", remaining: strokes };
      gesture.current = active;
      erase(active, [point]);
      return;
    }
    const marker = tool === "marker";
    const stroke: Stroke = {
      id: crypto.randomUUID(),
      kind: marker ? "marker" : "pen",
      color,
      size: marker ? size * MARKER_WIDTH_FACTOR : size,
      real: !marker && !steady && event.pointerType === "pen",
      points: [point],
    };
    gesture.current = { pointerId: event.pointerId, kind: "stroke", stroke };
    paintLive(stroke);
  };

  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === "touch" && touches.current.has(event.pointerId)) {
      touches.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (touches.current.size >= 2) {
        const next = centre();
        if (twoFingers.current) scrollBy(twoFingers.current.x - next.x, twoFingers.current.y - next.y);
        twoFingers.current = next;
        event.preventDefault();
        return;
      }
    }
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    event.preventDefault();
    if (event.pointerType === "pen") lastPenAt.current = performance.now();
    if (active.kind === "pan") {
      scrollBy(active.x - event.clientX, active.y - event.clientY);
      active.x = event.clientX;
      active.y = event.clientY;
      return;
    }
    // A fast pen moves several points between two events: the browser keeps them, so the line stays smooth.
    const events = event.nativeEvent.getCoalescedEvents?.() ?? [];
    const points = (events.length > 0 ? events : [event.nativeEvent]).map((item) => pointOf(item, event.currentTarget));
    if (active.kind === "stroke") {
      active.stroke.points.push(...points);
      paintLive(active.stroke);
    } else {
      erase(active, points);
    }
  };

  const finish = (event: PointerEvent<HTMLCanvasElement>, keep: boolean) => {
    touches.current.delete(event.pointerId);
    if (touches.current.size < 2) twoFingers.current = null;
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    gesture.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    paintLive(null);
    if (active.kind === "pan") return;
    if (!keep) {
      // A cancelled gesture (the system took the touch) leaves the page as it was.
      paintBase(strokes);
      return;
    }
    if (active.kind === "stroke") {
      onChange([...strokes, active.stroke]);
      if (onNearEnd && active.stroke.points.some((point) => point[1] > height - GROW_EDGE)) onNearEnd();
    } else if (active.remaining.length !== strokes.length) {
      onChange(active.remaining);
    }
  };

  return (
    <div ref={areaRef} className="size-full overflow-auto overscroll-contain">
      <div className="flex min-h-full min-w-full flex-col p-1.5">
        {/* The paper is drawn on the canvas, white in both themes: ink does not follow the theme. */}
        <div className="relative mx-auto mt-auto rounded-sm shadow-[0_1px_2px_rgb(0_0_0/0.12),0_12px_32px_-8px_rgb(0_0_0/0.3)]" style={{ width: box.width, height: box.height }}>
          <canvas ref={baseRef} className="absolute inset-0 size-full rounded-sm" aria-hidden="true" />
          <canvas
            ref={liveRef}
            role="img"
            aria-label={label}
            className={`absolute inset-0 size-full touch-none select-none ${tool === "move" ? "cursor-grab" : "cursor-crosshair"}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(event) => finish(event, true)}
            onPointerCancel={(event) => finish(event, false)}
            onLostPointerCapture={(event) => finish(event, false)}
          />
          {/* Where one A5 page ends and the next begins: on screen only. */}
          {layout === "pages"
            ? Array.from({ length: Math.round(height / PAGE_HEIGHT) - 1 }, (_, index) => (
                <div key={index} aria-hidden="true" className="pointer-events-none absolute inset-x-0 border-t-2 border-dashed border-slate-400/70" style={{ top: `${((index + 1) * PAGE_HEIGHT * 100) / height}%` }}>
                  <span className="absolute start-2 top-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{pageLabel(index + 2)}</span>
                </div>
              ))
            : null}
        </div>
        {below ? <div className="mx-auto mb-auto flex shrink-0 flex-wrap justify-center gap-2 pt-3 pb-2">{below}</div> : null}
      </div>
    </div>
  );
}
