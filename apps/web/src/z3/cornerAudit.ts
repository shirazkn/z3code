export interface CornerFailure {
  readonly element: string;
  readonly corner: string;
  readonly radius: number;
  readonly concentric: number;
  readonly gaps: readonly [number, number];
  readonly outer: string;
}

const CORNERS = ["TopLeft", "TopRight", "BottomRight", "BottomLeft"] as const;
type Corner = (typeof CORNERS)[number];
type Rect = Pick<DOMRect, "left" | "top" | "right" | "bottom" | "width" | "height">;

interface Outer {
  readonly name: string;
  readonly rect: Rect;
  readonly radius: (corner: Corner) => number;
  /** Boxes this far in or less are clipped to the outer shape. */
  readonly clipWithin: number;
  /** The share of the gap a nested radius loses: 1 for a CSS arc, ¾ for the macOS squircle. */
  readonly gapShare: number;
}

// Any color notation ends in its alpha when one is given: "rgba(…, 0)", "oklab(… / 0)".
const transparent = (color: string) =>
  color === "transparent" || /(?:,|\/)\s*0(?:\.0+)?\)$/.test(color);

/** A box the eye reads as a shape: a fill, a border, a shadow or an image. */
function drawn(element: Element, style: CSSStyleDeclaration): boolean {
  return (
    !transparent(style.backgroundColor) ||
    Number.parseFloat(style.borderTopWidth) > 0 ||
    Number.parseFloat(style.borderLeftWidth) > 0 ||
    style.boxShadow !== "none" ||
    style.backgroundImage !== "none" ||
    element instanceof HTMLImageElement
  );
}

function visible(element: Element, rect: DOMRect): boolean {
  if (rect.width < 8 || rect.height < 8 || rect.bottom <= 0 || rect.right <= 0) return false;
  if (rect.top >= innerHeight || rect.left >= innerWidth) return false;
  return element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
}

function cssRadius(rect: Rect, style: CSSStyleDeclaration, corner: Corner): number {
  const value = style[`border${corner}Radius`].split(" ")[0] ?? "0";
  const length = value.endsWith("%")
    ? (Number.parseFloat(value) / 100) * Math.min(rect.width, rect.height)
    : Number.parseFloat(value) || 0;
  return Math.min(length, rect.width / 2, rect.height / 2);
}

function gaps(corner: Corner, inner: Rect, outer: Rect): [number, number] {
  const x = corner.endsWith("Left") ? inner.left - outer.left : outer.right - inner.right;
  const y = corner.startsWith("Top") ? inner.top - outer.top : outer.bottom - inner.bottom;
  return [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
}

function label(element: Element): string {
  const data = [...element.attributes]
    .filter((a) => a.name.startsWith("data-") && a.name !== "data-state")
    .slice(0, 2)
    .map((a) => a.name);
  const text = element.textContent?.trim().slice(0, 24);
  return `${element.tagName.toLowerCase()}${data.length ? `[${data.join(",")}]` : ""}${text ? ` "${text}"` : ""}`;
}

/** The nearest rounded ancestor that is drawn or clips. */
function container(element: Element, drawnBoxes: ReadonlySet<Element>): Outer | null {
  for (let at = element.parentElement; at; at = at.parentElement) {
    const rect = at.getBoundingClientRect();
    const style = getComputedStyle(at);
    const clips = style.overflow !== "visible";
    if (!drawnBoxes.has(at) && !clips) continue;
    if (!CORNERS.some((c) => cssRadius(rect, style, c) > 0)) continue;
    return {
      name: label(at),
      rect,
      radius: (corner) => cssRadius(rect, style, corner),
      clipWithin: clips ? (Number.parseFloat(style.borderTopWidth) || 0) + 0.5 : -1,
      gapShare: 1,
    };
  }
  return null;
}

/**
 * Lists drawn corners inside a rounded container's curve that are not concentric with it (radius =
 * outer radius − gap, equal gaps); `windowRadius` adds the window. Dev only: Z3CODE.md.
 */
export function auditCorners(windowRadius = 0): CornerFailure[] {
  const drawnBoxes = new Set<Element>();
  for (const element of document.querySelectorAll("body *")) {
    const rect = element.getBoundingClientRect();
    if (visible(element, rect) && drawn(element, getComputedStyle(element))) {
      drawnBoxes.add(element);
    }
  }
  const viewport: Outer = {
    name: "window",
    rect: {
      left: 0,
      top: 0,
      right: innerWidth,
      bottom: innerHeight,
      width: innerWidth,
      height: innerHeight,
    },
    radius: () => windowRadius,
    clipWithin: 0.5,
    gapShare: 0.75,
  };
  const failures: CornerFailure[] = [];
  for (const element of drawnBoxes) {
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const parent = container(element, drawnBoxes);
    const outers = [parent, windowRadius > 0 ? viewport : null].filter((o) => o !== null);
    for (const corner of CORNERS) {
      const own = cssRadius(rect, style, corner);
      for (const outer of outers) {
        const outerRadius = outer.radius(corner);
        const [x, y] = gaps(corner, rect, outer.rect);
        // Only a corner inside the container's curve reads against it.
        if (x < 0 || y < 0 || Math.max(x, y) >= outerRadius) continue;
        if (Math.max(x, y) <= outer.clipWithin && own <= outerRadius) continue;
        const concentric = outerRadius - Math.max(x, y) * outer.gapShare;
        if (Math.abs(own - concentric) > 1 || Math.abs(x - y) > 1) {
          failures.push({
            element: label(element),
            corner,
            radius: +own.toFixed(1),
            concentric: +concentric.toFixed(1),
            gaps: [x, y],
            outer: outer.name,
          });
        }
      }
    }
  }
  return failures;
}
