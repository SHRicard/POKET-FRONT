/** Geometry of the guide: the hole around the element and where the speech bubble goes. */

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Size {
  width: number;
  height: number;
}

/** The element's rect grown by `padding` (plus `extraTop` above it), kept inside the screen. */
export function holeAround(target: Rect, screen: Size, padding: number, extraTop = 0): Rect {
  const x = Math.max(0, target.x - padding);
  const y = Math.max(0, target.y - padding - extraTop);
  const right = Math.min(screen.width, target.x + target.width + padding);
  const bottom = Math.min(screen.height, target.y + target.height + padding);
  return { x, y, width: Math.max(0, right - x), height: Math.max(0, bottom - y) };
}

/** SVG path of the dimmed screen with a rounded hole (draw it with `fillRule="evenodd"`). */
export function maskPath(screen: Size, hole: Rect | null, radius: number): string {
  const outer = `M0 0H${screen.width}V${screen.height}H0Z`;
  if (!hole || hole.width === 0 || hole.height === 0) return outer;
  const r = Math.min(radius, hole.width / 2, hole.height / 2);
  const { x, y, width: w, height: h } = hole;
  return (
    `${outer}M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}` +
    `V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}` +
    `H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}` +
    `V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
  );
}

export interface BubblePlacement {
  /** Below the hole (element in the top half) or above it. */
  side: 'below' | 'above';
  /** `top` of the bubble when below, `bottom` (from the screen's bottom edge) when above. */
  offset: number;
  /** Left of the bubble's arrow, relative to the bubble. */
  arrowLeft: number;
}

export interface BubbleMetrics {
  /** Gap between the hole and the bubble (the arrow sits in it). */
  gap: number;
  /** Side margin of the bubble (it spans the screen width minus the margins). */
  margin: number;
  arrowSize: number;
  /** The arrow keeps this distance from the bubble's rounded corners. */
  cornerInset: number;
}

export function placeBubble(hole: Rect, screen: Size, metrics: BubbleMetrics): BubblePlacement {
  const centerY = hole.y + hole.height / 2;
  const side = centerY < screen.height / 2 ? 'below' : 'above';
  const offset =
    side === 'below' ? hole.y + hole.height + metrics.gap : screen.height - hole.y + metrics.gap;
  const bubbleWidth = screen.width - metrics.margin * 2;
  const centerX = hole.x + hole.width / 2 - metrics.margin - metrics.arrowSize / 2;
  const maxArrowLeft = bubbleWidth - metrics.arrowSize - metrics.cornerInset;
  const arrowLeft = Math.max(metrics.cornerInset, Math.min(maxArrowLeft, centerX));
  return { side, offset, arrowLeft };
}
