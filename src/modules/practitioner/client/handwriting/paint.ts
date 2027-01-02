import { getStroke } from "perfect-freehand";
import { HEADER_HEIGHT, MARKER_OPACITY, PAGE_HEIGHT, PAGE_WIDTH, type Letterhead, type PageLayout, type PaperKey, type Stroke } from "../../entities/handwriting";

const average = (a: number, b: number) => (a + b) / 2;

/** The outline of one stroke as a filled shape (perfect-freehand makes the outline; this turns it into a smooth path). */
function outlinePath(stroke: Stroke): Path2D {
  const marker = stroke.kind === "marker";
  const outline = getStroke(stroke.points, {
    size: stroke.size,
    // A pressure-sensitive pen thickens and thins; a steady line and a marker keep one width.
    thinning: marker ? 0 : stroke.real ? 0.55 : 0.25,
    smoothing: 0.55,
    streamline: marker ? 0.6 : 0.5,
    simulatePressure: !marker && !stroke.real,
    // A marker is cut square, not pointed at both ends.
    ...(marker && { start: { taper: 0, cap: true }, end: { taper: 0, cap: true } }),
    last: true,
  });
  if (outline.length < 4) return new Path2D();
  let [a, b] = outline;
  const c = outline[2];
  let d = `M${a[0].toFixed(2)},${a[1].toFixed(2)} Q${b[0].toFixed(2)},${b[1].toFixed(2)} ${average(b[0], c[0]).toFixed(2)},${average(b[1], c[1]).toFixed(2)} T`;
  for (let index = 2; index < outline.length - 1; index++) {
    a = outline[index];
    b = outline[index + 1];
    d += `${average(a[0], b[0]).toFixed(2)},${average(a[1], b[1]).toFixed(2)} `;
  }
  return new Path2D(`${d}Z`);
}

/** Draws strokes on a canvas whose drawing space is already scaled to page units. */
export function paintStrokes(context: CanvasRenderingContext2D, strokes: Stroke[]) {
  for (const stroke of strokes) {
    context.globalAlpha = stroke.kind === "marker" ? MARKER_OPACITY : 1;
    context.fillStyle = stroke.color;
    context.fill(outlinePath(stroke));
  }
  context.globalAlpha = 1;
}

/** Distance between ruled lines, grid lines and dots, in page units (about 7 mm). */
const RULE = 72;

/** The rows of lines or dots; with "pages" they start again on every page so each sheet looks the same. */
function* rowsOf(height: number, restart: boolean, first: number) {
  const period = restart ? PAGE_HEIGHT : height;
  for (let top = 0; top < height; top += period) {
    for (let y = top + first; y < Math.min(top + period, height); y += RULE) yield y;
  }
}

/** White paper with its lines, grid or dots (drawn in page units, like the strokes). */
export function paintPaper(context: CanvasRenderingContext2D, paper: PaperKey, height: number, layout: PageLayout) {
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, PAGE_WIDTH, height);
  if (paper === "plain") return;
  context.strokeStyle = "#d5dce8";
  context.fillStyle = "#b9c3d3";
  context.lineWidth = 2;
  if (paper === "lined" || paper === "grid") {
    context.beginPath();
    for (const y of rowsOf(height, layout === "pages", RULE * 2)) {
      context.moveTo(0, y);
      context.lineTo(PAGE_WIDTH, y);
    }
    if (paper === "grid") {
      for (let x = RULE; x < PAGE_WIDTH; x += RULE) {
        context.moveTo(x, 0);
        context.lineTo(x, height);
      }
    }
    context.stroke();
    return;
  }
  for (const y of rowsOf(height, layout === "pages", RULE)) {
    for (let x = RULE; x < PAGE_WIDTH; x += RULE) {
      context.beginPath();
      context.arc(x, y, 3.5, 0, Math.PI * 2);
      context.fill();
    }
  }
}

const SERIF = "Georgia, 'Times New Roman', 'Noto Serif Tamil', 'Noto Serif Devanagari', serif";
const SANS = "system-ui, 'Segoe UI', 'Noto Sans Tamil', 'Noto Sans Devanagari', sans-serif";
const SIDE = 70;

/** Text that is made smaller, down to a limit, until it fits the width. */
function fitText(context: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, size: number) {
  let current = size;
  context.font = `${current}px ${SANS}`;
  while (current > 22 && context.measureText(text).width > width) {
    current -= 2;
    context.font = `${current}px ${SANS}`;
  }
  context.fillText(text, x, y, width);
}

/** One label with its line to write on, and the value (when there is one) sitting on the line. */
function field(context: CanvasRenderingContext2D, label: string, value: string, x: number, y: number, right: number) {
  context.fillStyle = "#5b6472";
  context.font = `30px ${SANS}`;
  context.textAlign = "left";
  context.fillText(label, x, y);
  const start = x + context.measureText(label).width + 16;
  context.strokeStyle = "#8d96a5";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(start, y + 8);
  context.lineTo(right, y + 8);
  context.stroke();
  if (value) {
    context.fillStyle = "#111827";
    fitText(context, value, start + 8, y, right - start - 12, 36);
  }
}

/** The clinic's name and address, then the patient's details, in the top `HEADER_HEIGHT` of the page. */
export function paintLetterhead(context: CanvasRenderingContext2D, letterhead: Letterhead) {
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, PAGE_WIDTH, HEADER_HEIGHT);
  context.textBaseline = "alphabetic";
  context.textAlign = "center";
  context.fillStyle = "#111827";
  context.font = `bold 60px ${SERIF}`;
  context.fillText(letterhead.clinic, PAGE_WIDTH / 2, 105, PAGE_WIDTH - SIDE * 2);
  context.fillStyle = "#374151";
  context.font = `30px ${SANS}`;
  letterhead.lines.forEach((line, index) => context.fillText(line, PAGE_WIDTH / 2, 160 + index * 42, PAGE_WIDTH - SIDE * 2));
  context.strokeStyle = "#111827";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(SIDE, 236);
  context.lineTo(PAGE_WIDTH - SIDE, 236);
  context.stroke();
  const { labels, values } = letterhead;
  field(context, labels.name, values.name, SIDE, 310, 900);
  field(context, labels.ageSex, values.ageSex, 940, 310, PAGE_WIDTH - SIDE);
  field(context, labels.mobile, values.mobile, SIDE, 385, 900);
  field(context, labels.date, values.date, 940, 385, PAGE_WIDTH - SIDE);
  context.textAlign = "left";
  context.strokeStyle = "#111827";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(SIDE, HEADER_HEIGHT - 6);
  context.lineTo(PAGE_WIDTH - SIDE, HEADER_HEIGHT - 6);
  context.stroke();
}

/** Paints the paper, the clinic's heading (when there is one) and the strokes on a canvas, scaled so the page fits its whole width and height. */
export function paintPage(canvas: HTMLCanvasElement, paper: PaperKey, height: number, strokes: Stroke[], letterhead: Letterhead | null, layout: PageLayout) {
  const context = canvas.getContext("2d");
  if (!context) return;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.setTransform(canvas.width / PAGE_WIDTH, 0, 0, canvas.height / height, 0, 0);
  paintPaper(context, paper, height, layout);
  if (letterhead) paintLetterhead(context, letterhead);
  paintStrokes(context, strokes);
}

/** The document as PNGs (paper, heading and strokes) at its own size: one picture per A5 page in "pages", one picture in "long". */
export function renderPageImages(strokes: Stroke[], paper: PaperKey, height: number, letterhead: Letterhead | null, layout: PageLayout): string[] {
  const full = document.createElement("canvas");
  full.width = PAGE_WIDTH;
  full.height = height;
  paintPage(full, paper, height, strokes, letterhead, layout);
  if (layout === "long" || height <= PAGE_HEIGHT) return [full.toDataURL("image/png")];
  const images: string[] = [];
  for (let top = 0; top < height; top += PAGE_HEIGHT) {
    const slice = document.createElement("canvas");
    slice.width = PAGE_WIDTH;
    slice.height = Math.min(PAGE_HEIGHT, height - top);
    slice.getContext("2d")?.drawImage(full, 0, top, PAGE_WIDTH, slice.height, 0, 0, PAGE_WIDTH, slice.height);
    images.push(slice.toDataURL("image/png"));
  }
  return images;
}
