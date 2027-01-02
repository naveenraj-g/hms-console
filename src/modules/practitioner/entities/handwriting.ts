/**
 * A handwritten prescription: what the doctor writes with a stylus (or a finger or mouse) on a blank page.
 *
 * The page is stored as STROKES, not as a picture: every stroke keeps its points, colour and pen size, so the writing can be
 * opened again and edited (undo, erase, add more). The picture (`image`) is made from the strokes when the doctor saves, and is
 * what everyone else would see. All coordinates are in page units (`PAGE_WIDTH` wide, so 1 unit is about 0.1 mm of an A5
 * sheet), never in screen pixels, so a page written on a tablet looks the same on a phone or a desktop.
 */

/** x and y in page units, and the pen's pressure from 0 to 1 (0.5 for a finger or mouse, which have none). */
export type Point = [x: number, y: number, pressure: number];

/** A pen writes solid ink; a marker is a wide, see-through highlighter. */
export type StrokeKind = "pen" | "marker";

export interface Stroke {
  id: string;
  kind: StrokeKind;
  /** Ink colour (a hex value). */
  color: string;
  /** Width in page units (for a marker, already multiplied by `MARKER_WIDTH_FACTOR`). */
  size: number;
  /** True when the line thickens and thins with the pen's pressure. Otherwise it is steady (a finger, a mouse, or the steady setting). */
  real: boolean;
  points: Point[];
}

/** A5 (a prescription pad) is 148 x 210 mm: 1480 x 2100 units. */
export const PAGE_WIDTH = 1480;
export const PAGE_HEIGHT = 2100;

/** What the paper looks like under the writing. */
export const PAPERS = ["plain", "lined", "grid", "dots"] as const;
export type PaperKey = (typeof PAPERS)[number];

/**
 * Ink colours. These are real colours on purpose: the paper is always white, in the light and the dark theme, and ink does not
 * follow the theme.
 */
export const INKS = [
  { key: "black", value: "#000000" },
  { key: "blue", value: "#1d4ed8" },
  { key: "navy", value: "#1e3a8a" },
  { key: "red", value: "#dc2626" },
  { key: "orange", value: "#ea580c" },
  { key: "green", value: "#15803d" },
  { key: "teal", value: "#0f766e" },
  { key: "purple", value: "#7e22ce" },
  { key: "brown", value: "#78350f" },
  { key: "gray", value: "#6b7280" },
] as const;
export type InkKey = (typeof INKS)[number]["key"];

/** Pen width in page units: on a tablet about 2 screen pixels at 5 and 7 at 15. The doctor can pick any width in the range. */
export const PEN_WIDTH = { min: 2, max: 40, default: 9 } as const;
/** Quick choices beside the slider. */
export const PEN_PRESETS = [
  { key: "fine", value: 5 },
  { key: "medium", value: 9 },
  { key: "bold", value: 15 },
] as const;
export type PenPresetKey = (typeof PEN_PRESETS)[number]["key"];

/** A marker is this many times wider than the pen width chosen, and lets the paper show through. */
export const MARKER_WIDTH_FACTOR = 3;
export const MARKER_OPACITY = 0.38;

/** "move" drags the page around when it is zoomed in. */
export type Tool = "pen" | "marker" | "eraser" | "move";

/** How far the page can be zoomed in, as steps of the fitted size. */
export const ZOOM_STEPS = [1, 1.5, 2, 3, 4] as const;

/** How far from the eraser a stroke is taken away, in page units. */
export const ERASER_RADIUS = 28;

/** Height of the clinic's heading at the top of the page, in page units. */
export const HEADER_HEIGHT = 430;

/** The words of the heading: the clinic, and the patient's details filled in from the visit (an empty value leaves a blank line to write on). */
export interface Letterhead {
  clinic: string;
  lines: readonly string[];
  labels: { name: string; ageSex: string; mobile: string; date: string };
  values: { name: string; ageSex: string; mobile: string; date: string };
}

/** How a long prescription is written: on more A5 pages one below the other, or on one page that grows longer. */
export const PAGE_LAYOUTS = ["pages", "long"] as const;
export type PageLayout = (typeof PAGE_LAYOUTS)[number];

/** A one-page document is `PAGE_HEIGHT` tall. In "pages" it grows by whole pages, in "long" by this much. */
export const LONG_STEP = 700;
/** The most a document can grow to (six pages). */
export const MAX_HEIGHT = PAGE_HEIGHT * 6;
/** A stroke that ends this close to the bottom of a long page makes it longer. */
export const GROW_EDGE = 180;

/**
 * What a page is for. Most are the consultation's own tabs (a prescription for the Medicines tab, lab tests, diagnosis, findings), so a page
 * written in a tab starts as that tab's kind; the rest are the doctor's notes and advice for the patient. The pharmacy and billing
 * will read prescriptions, the laboratory the lab tests.
 */
export const PAGE_KINDS = ["prescription", "lab_tests", "diagnosis", "findings", "notes", "advice"] as const;
export type PageKind = (typeof PAGE_KINDS)[number];

/** The kinds that are printed on the clinic's heading (what goes to another desk); the others are the doctor's own writing. */
export const HEADING_KINDS: readonly PageKind[] = ["prescription", "lab_tests"];

/** The kind of page a tab starts: its own kind in the four record tabs, notes anywhere else. */
export function pageKindForTab(tab: string): PageKind {
  switch (tab) {
    case "medication_request":
      return "prescription";
    case "service_request":
      return "lab_tests";
    case "condition":
      return "diagnosis";
    case "observation":
      return "findings";
    default:
      return "notes";
  }
}

/** What the doctor saved: the strokes (to edit again) and the picture made from them. */
export interface HandwrittenPrescription {
  id: string;
  kind: PageKind;
  layout: PageLayout;
  strokes: Stroke[];
  /** Page height in page units (the width is `PAGE_WIDTH`); `PAGE_HEIGHT` today, kept so other sizes can come later. */
  height: number;
  paper: PaperKey;
  /** The clinic's heading is printed at the top. */
  letterhead: boolean;
  /** The pictures (PNG data addresses, with paper and heading): one per A5 page in "pages", one in "long". */
  images: string[];
  /** When it was saved (ISO). */
  writtenAt: string;
}

const distanceToSegment = (px: number, py: number, ax: number, ay: number, bx: number, by: number): number => {
  const dx = bx - ax;
  const dy = by - ay;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
};

/** True when the point (x, y) is within `radius` of the stroke's line (its width counts too). */
export function strokeIsNear(stroke: Stroke, x: number, y: number, radius: number): boolean {
  const reach = radius + stroke.size / 2;
  const { points } = stroke;
  if (points.length === 1) return Math.hypot(x - points[0][0], y - points[0][1]) <= reach;
  for (let index = 1; index < points.length; index++) {
    const [ax, ay] = points[index - 1];
    const [bx, by] = points[index];
    if (distanceToSegment(x, y, ax, ay, bx, by) <= reach) return true;
  }
  return false;
}
