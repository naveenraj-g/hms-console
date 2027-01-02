import { getStroke } from "perfect-freehand";
import { MARKER_OPACITY, PAGE_WIDTH, type PaperKey, type Stroke } from "../../entities/handwriting";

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

/** White paper with its lines, grid or dots (drawn in page units, like the strokes). */
export function paintPaper(context: CanvasRenderingContext2D, paper: PaperKey, height: number) {
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, PAGE_WIDTH, height);
  if (paper === "plain") return;
  context.strokeStyle = "#d5dce8";
  context.fillStyle = "#b9c3d3";
  context.lineWidth = 2;
  if (paper === "lined" || paper === "grid") {
    context.beginPath();
    for (let y = RULE * 2; y < height; y += RULE) {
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
  for (let y = RULE; y < height; y += RULE) {
    for (let x = RULE; x < PAGE_WIDTH; x += RULE) {
      context.beginPath();
      context.arc(x, y, 3.5, 0, Math.PI * 2);
      context.fill();
    }
  }
}

/** Paints the paper and the strokes on a canvas, scaled so the page fits its whole width and height. */
export function paintPage(canvas: HTMLCanvasElement, paper: PaperKey, height: number, strokes: Stroke[]) {
  const context = canvas.getContext("2d");
  if (!context) return;
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.setTransform(canvas.width / PAGE_WIDTH, 0, 0, canvas.height / height, 0, 0);
  paintPaper(context, paper, height);
  paintStrokes(context, strokes);
}

/** The page as a PNG (its paper and the strokes on it) at the page's own size. */
export function renderPageImage(strokes: Stroke[], paper: PaperKey, height: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_WIDTH;
  canvas.height = height;
  paintPage(canvas, paper, height, strokes);
  return canvas.toDataURL("image/png");
}
