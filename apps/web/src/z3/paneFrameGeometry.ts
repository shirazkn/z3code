import type { Direction } from "./layout";

export type FrameMarkKind = "inward-pill" | "bevel" | "arch" | "step" | "diamond" | "glass" | "hex";

export interface FrameSpec {
  readonly strokeWidth: number;
  /** Every theme's mark but the default folds the frame line itself, in its color and weight. */
  readonly mark: FrameMarkKind;
  readonly stroke: string;
  /** Light-mode-only outer-left expansion to replace a 1px sidebar border cleanly (`brat`). */
  readonly expandLightOuterLeft?: true;
}

const DEFAULT_SPEC: FrameSpec = {
  strokeWidth: 1,
  mark: "inward-pill",
  stroke: "var(--z3-frame-color, var(--ring))",
};

/** Declarative boundary + edge-mark specification for every theme. */
export const FRAME_SPECS: Readonly<Record<string, FrameSpec>> = {
  gelato: { strokeWidth: 1.5, mark: "arch", stroke: "var(--z3-band)" },
  phoenix: { strokeWidth: 1.5, mark: "diamond", stroke: "var(--z3-frame-color)" },
  kida: { strokeWidth: 1, mark: "bevel", stroke: "var(--z3-band)" },
  figure8: { strokeWidth: 1, mark: "arch", stroke: "var(--z3-frame)" },
  vanisher: { strokeWidth: 1, mark: "bevel", stroke: "var(--z3-chart-line)" },
  brat: {
    strokeWidth: 2,
    mark: "step",
    stroke: "var(--z3-band)",
    expandLightOuterLeft: true,
  },
  mdvln: { strokeWidth: 1.5, mark: "diamond", stroke: "var(--z3-frame)" },
  moonlight: { strokeWidth: 1.5, mark: "diamond", stroke: "var(--z3-frame-color)" },
  boards: { strokeWidth: 2, mark: "hex", stroke: "var(--z3-print)" },
  louie: { strokeWidth: 1.5, mark: "arch", stroke: "var(--z3-paint)" },
  vegas: { strokeWidth: 1.5, mark: "glass", stroke: "var(--z3-frame-color)" },
};

export function frameSpecFor(themeId: string): FrameSpec {
  return FRAME_SPECS[themeId] ?? DEFAULT_SPEC;
}

export interface EdgeNeighbor {
  readonly direction: Direction;
  /** Center of the shared edge segment in `<TabGrid>` pixel coordinates (x for up/down, y for left/right). */
  readonly mid: number;
  /** Neighbor pane's hue slot (0..3), used by neighbor-colored inward pills. */
  readonly hue: number | undefined;
}

export interface FrameLayoutInput {
  readonly cellLeft: number;
  readonly cellTop: number;
  readonly cellWidth: number;
  readonly cellHeight: number;
  readonly gridWidth: number;
  readonly gridHeight: number;
  readonly nativeWindowControls: boolean;
  readonly sidebarCollapsed: boolean;
  readonly expandOuterLeft: boolean;
  readonly neighbors: ReadonlyArray<EdgeNeighbor>;
}

export interface FrameEdge {
  readonly direction: Direction;
  /** Distance along the edge in local frame coordinates (x for up/down, y for left/right). */
  readonly pos: number;
  readonly hue: number | undefined;
}

export interface FrameGeometry {
  /** Frame box position relative to `<TabGrid>` in CSS px. */
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly radiusBR: number;
  readonly radiusBL: number;
  readonly edges: Readonly<Partial<Record<Direction, FrameEdge>>>;
}

const MAC_WINDOW_RADIUS = 16;

/**
 * Computes the single unified frame box covering every 1px split seam and the 1px tab-bar rule,
 * plus the local coordinates of every neighbor edge midpoint.
 */
export function computeFrameGeometry(input: FrameLayoutInput): FrameGeometry {
  const {
    cellLeft,
    cellTop,
    cellWidth,
    cellHeight,
    gridWidth,
    gridHeight,
    nativeWindowControls,
    sidebarCollapsed,
    expandOuterLeft,
    neighbors,
  } = input;

  const cellRight = cellLeft + cellWidth;
  const cellBottom = cellTop + cellHeight;
  const innerLeft = cellLeft > 0.5;
  const innerTop = cellTop > 0.5;
  const outerRight = gridWidth - cellRight < 0.5;
  const outerBottom = gridHeight - cellBottom < 0.5;

  const left = !innerLeft && expandOuterLeft ? cellLeft - 1 : cellLeft;
  const top = innerTop ? cellTop : cellTop - 1;
  const right = outerRight ? cellRight : cellRight + 1;
  const bottom = outerBottom ? cellBottom : cellBottom + 1;
  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);

  const radiusBR = nativeWindowControls && outerBottom && outerRight ? MAC_WINDOW_RADIUS : 0;
  const radiusBL =
    nativeWindowControls && sidebarCollapsed && outerBottom && !innerLeft ? MAC_WINDOW_RADIUS : 0;

  const edges: Partial<Record<Direction, FrameEdge>> = {};
  for (const n of neighbors) {
    const pos = n.direction === "up" || n.direction === "down" ? n.mid - left : n.mid - top;
    edges[n.direction] = { direction: n.direction, pos, hue: n.hue };
  }

  return { left, top, width, height, radiusBR, radiusBL, edges };
}

export interface FrameMarkRender {
  readonly direction: Direction;
  readonly hue: number | undefined;
  /** Interior pocket path behind a fold (filled with `--z3-pane` or `--z3-band`). */
  readonly fillPath?: string;
  /** Filled inward pill in the neighbor's color (default spec only). */
  readonly pillPath?: string;
}

export interface FrameRenderPaths {
  /** One closed border path, folds included. */
  readonly perimeterPath: string;
  readonly lineJoin: "miter" | "round";
  /** Per-edge pockets and pills tagged with `data-z3-move-hint`. */
  readonly marks: ReadonlyArray<FrameMarkRender>;
}

interface EdgeAxis {
  readonly dir: Direction;
  readonly ox: number;
  readonly oy: number;
  readonly tx: number;
  readonly ty: number;
  readonly nx: number;
  readonly ny: number;
  /** Start parameter along edge (after previous corner inset/arc). */
  readonly t0: number;
  /** End parameter along edge (before next corner inset/arc). */
  readonly t1: number;
  /** Midpoint along edge in `t` parameter space, or null if no neighbor. */
  readonly mid: number | null;
  readonly hue: number | undefined;
}

const fmt = (n: number) => `${Math.round(n * 100) / 100}`;
const xy = (ax: EdgeAxis, along: number, out: number): readonly [number, number] => [
  ax.ox + ax.tx * along + ax.nx * out,
  ax.oy + ax.ty * along + ax.ny * out,
];
const pt = (ax: EdgeAxis, along: number, out: number) => {
  const [x, y] = xy(ax, along, out);
  return `${fmt(x)} ${fmt(y)}`;
};

function makeAxes(
  geom: FrameGeometry,
  strokeWidth: number,
): readonly [EdgeAxis, EdgeAxis, EdgeAxis, EdgeAxis] {
  const { width: w, height: h, radiusBR, radiusBL, edges } = geom;
  const s = strokeWidth / 2;
  const rBR = radiusBR > 0 ? Math.max(0, radiusBR - s) : 0;
  const rBL = radiusBL > 0 ? Math.max(0, radiusBL - s) : 0;

  return [
    {
      dir: "up",
      ox: 0,
      oy: s,
      tx: 1,
      ty: 0,
      nx: 0,
      ny: -1,
      t0: s,
      t1: w - s,
      mid: edges.up ? edges.up.pos : null,
      hue: edges.up?.hue,
    },
    {
      dir: "right",
      ox: w - s,
      oy: 0,
      tx: 0,
      ty: 1,
      nx: 1,
      ny: 0,
      t0: s,
      t1: h - s - rBR,
      mid: edges.right ? edges.right.pos : null,
      hue: edges.right?.hue,
    },
    {
      dir: "down",
      ox: w,
      oy: h - s,
      tx: -1,
      ty: 0,
      nx: 0,
      ny: 1,
      t0: s + rBR,
      t1: w - s - rBL,
      mid: edges.down ? w - edges.down.pos : null,
      hue: edges.down?.hue,
    },
    {
      dir: "left",
      ox: s,
      oy: h,
      tx: 0,
      ty: -1,
      nx: -1,
      ny: 0,
      t0: s + rBL,
      t1: h - s,
      mid: edges.left ? h - edges.left.pos : null,
      hue: edges.left?.hue,
    },
  ];
}

/** Clamps a mark's center inside the straight portion of an edge; returns null if the edge is too short. */
function fitMid(ax: EdgeAxis, halfSpan: number): number | null {
  if (ax.mid === null) return null;
  const margin = 4;
  const min = ax.t0 + halfSpan + margin;
  const max = ax.t1 - halfSpan - margin;
  if (min > max) return null;
  return Math.min(max, Math.max(min, ax.mid));
}

interface EdgeSegmentResult {
  /** SVG path commands continuing from `(t0, 0)` to `(t1, 0)`. */
  readonly strokeCmds: string;
  readonly mark?: FrameMarkRender;
}

/** Builds the path commands and auxiliary overlay for one edge according to `mark`. */
function buildEdge(ax: EdgeAxis, spec: FrameSpec): EdgeSegmentResult {
  const s = spec.strokeWidth / 2;
  // Interior fill extends 1px inside the focused pane so no subpixel seam shows behind a fold.
  const inner = -(s + 1);

  switch (spec.mark) {
    case "inward-pill": {
      const m = fitMid(ax, 16);
      const strokeCmds = `L ${pt(ax, ax.t1, 0)}`;
      if (m === null) return { strokeCmds };
      // 4x32px pill flush with the outer edge (`out = s`), rounded (`r = 3`) toward the focused pane.
      const r = 3;
      const depth = 4;
      const outOuter = s;
      const outInner = s - depth;
      const pillPath = [
        `M ${pt(ax, m - 16, outOuter)}`,
        `L ${pt(ax, m - 16, outInner + r)}`,
        `A ${r} ${r} 0 0 0 ${pt(ax, m - 16 + r, outInner)}`,
        `L ${pt(ax, m + 16 - r, outInner)}`,
        `A ${r} ${r} 0 0 0 ${pt(ax, m + 16, outInner + r)}`,
        `L ${pt(ax, m + 16, outOuter)}`,
        "Z",
      ].join(" ");
      return {
        strokeCmds,
        mark: { direction: ax.dir, hue: ax.hue, pillPath },
      };
    }

    case "bevel": {
      const half = 7;
      const m = fitMid(ax, half);
      if (m === null) return { strokeCmds: `L ${pt(ax, ax.t1, 0)}` };
      const out = 3.75;
      const a0 = m - half;
      const a1 = m - 3.25;
      const a2 = m + 3.25;
      const a3 = m + half;
      return {
        strokeCmds: `L ${pt(ax, a0, 0)} L ${pt(ax, a1, out)} L ${pt(ax, a2, out)} L ${pt(ax, a3, 0)} L ${pt(ax, ax.t1, 0)}`,
        mark: {
          direction: ax.dir,
          hue: ax.hue,
          fillPath: `M ${pt(ax, a0, inner)} L ${pt(ax, a0, 0)} L ${pt(ax, a1, out)} L ${pt(ax, a2, out)} L ${pt(ax, a3, 0)} L ${pt(ax, a3, inner)} Z`,
        },
      };
    }

    case "step": {
      const half = 6;
      const m = fitMid(ax, half);
      if (m === null) return { strokeCmds: `L ${pt(ax, ax.t1, 0)}` };
      const out = 4;
      const a0 = m - half;
      const a1 = m + half;
      return {
        strokeCmds: `L ${pt(ax, a0, 0)} L ${pt(ax, a0, out)} L ${pt(ax, a1, out)} L ${pt(ax, a1, 0)} L ${pt(ax, ax.t1, 0)}`,
        mark: {
          direction: ax.dir,
          hue: ax.hue,
          fillPath: `M ${pt(ax, a0, inner)} L ${pt(ax, a0, out)} L ${pt(ax, a1, out)} L ${pt(ax, a1, inner)} Z`,
        },
      };
    }

    case "hex": {
      // Upper half of a regular pointy-top hexagon (R = 4.8, half = R * sqrt(3)/2, shoulder = R / 2).
      const half = 4.16;
      const shoulder = 2.4;
      const out = 4.8;
      const m = fitMid(ax, half);
      if (m === null) return { strokeCmds: `L ${pt(ax, ax.t1, 0)}` };
      const a0 = m - half;
      const a1 = m + half;
      const crest = `L ${pt(ax, a0, 0)} L ${pt(ax, a0, shoulder)} L ${pt(ax, m, out)} L ${pt(ax, a1, shoulder)} L ${pt(ax, a1, 0)}`;
      return {
        strokeCmds: `${crest} L ${pt(ax, ax.t1, 0)}`,
        mark: {
          direction: ax.dir,
          hue: ax.hue,
          fillPath: `M ${pt(ax, a0, inner)} ${crest} L ${pt(ax, a1, inner)} Z`,
        },
      };
    }

    case "diamond": {
      const half = 3.8;
      const m = fitMid(ax, half);
      if (m === null) return { strokeCmds: `L ${pt(ax, ax.t1, 0)}` };
      const out = 3.8;
      const a0 = m - half;
      const a1 = m + half;
      return {
        strokeCmds: `L ${pt(ax, a0, 0)} L ${pt(ax, m, out)} L ${pt(ax, a1, 0)} L ${pt(ax, ax.t1, 0)}`,
        mark: {
          direction: ax.dir,
          hue: ax.hue,
          fillPath: `M ${pt(ax, a0, inner)} L ${pt(ax, a0, 0)} L ${pt(ax, m, out)} L ${pt(ax, a1, 0)} L ${pt(ax, a1, inner)} Z`,
        },
      };
    }

    case "arch": {
      const half = 8;
      const m = fitMid(ax, half);
      if (m === null) return { strokeCmds: `L ${pt(ax, ax.t1, 0)}` };
      const out = 3.75;
      const a0 = m - half;
      const a1 = m + half;
      const c = half * 0.5;
      const curve = `C ${pt(ax, a0 + c, 0)} ${pt(ax, m - c, out)} ${pt(ax, m, out)} C ${pt(ax, m + c, out)} ${pt(ax, a1 - c, 0)} ${pt(ax, a1, 0)}`;
      return {
        strokeCmds: `L ${pt(ax, a0, 0)} ${curve} L ${pt(ax, ax.t1, 0)}`,
        mark: {
          direction: ax.dir,
          hue: ax.hue,
          fillPath: `M ${pt(ax, a0, inner)} L ${pt(ax, a0, 0)} ${curve} L ${pt(ax, a1, inner)} Z`,
        },
      };
    }

    case "glass": {
      const half = 9;
      const m = fitMid(ax, half);
      if (m === null) return { strokeCmds: `L ${pt(ax, ax.t1, 0)}` };
      const out = 3.75;
      const a0 = m - half;
      const f0 = m - 2.8;
      const f1 = m + 2.8;
      const a1 = m + half;
      const lip = [
        `C ${pt(ax, a0 + 3.2, 0)} ${pt(ax, f0 - 3.0, out)} ${pt(ax, f0, out)}`,
        `L ${pt(ax, f1, out)}`,
        `C ${pt(ax, f1 + 3.0, out)} ${pt(ax, a1 - 3.2, 0)} ${pt(ax, a1, 0)}`,
      ].join(" ");
      return {
        strokeCmds: `L ${pt(ax, a0, 0)} ${lip} L ${pt(ax, ax.t1, 0)}`,
        mark: {
          direction: ax.dir,
          hue: ax.hue,
          fillPath: `M ${pt(ax, a0, inner)} L ${pt(ax, a0, 0)} ${lip} L ${pt(ax, a1, inner)} Z`,
        },
      };
    }
  }
}

/**
 * Generates every SVG path for the focused pane boundary and its edge move indicators in one
 * shared local pixel coordinate frame (`0..geom.width`, `0..geom.height`).
 */
export function buildFramePaths(geom: FrameGeometry, spec: FrameSpec): FrameRenderPaths {
  const { width: w, height: h, radiusBR, radiusBL } = geom;
  if (w < 4 || h < 4) {
    return { perimeterPath: "", lineJoin: "miter", marks: [] };
  }

  const s = spec.strokeWidth / 2;
  const rBR = radiusBR > 0 ? Math.max(0, radiusBR - s) : 0;
  const rBL = radiusBL > 0 ? Math.max(0, radiusBL - s) : 0;
  const [up, right, down, left] = makeAxes(geom, spec.strokeWidth);

  const upSeg = buildEdge(up, spec);
  const rightSeg = buildEdge(right, spec);
  const downSeg = buildEdge(down, spec);
  const leftSeg = buildEdge(left, spec);

  const marks: FrameMarkRender[] = [];
  for (const seg of [upSeg, rightSeg, downSeg, leftSeg]) {
    if (seg.mark) marks.push(seg.mark);
  }

  const lineJoin = spec.mark === "bevel" || spec.mark === "glass" ? "round" : "miter";
  const brCorner = rBR > 0 ? `A ${fmt(rBR)} ${fmt(rBR)} 0 0 1 ${pt(down, down.t0, 0)}` : "";
  const blCorner = rBL > 0 ? `A ${fmt(rBL)} ${fmt(rBL)} 0 0 1 ${pt(left, left.t0, 0)}` : "";
  const body = [
    upSeg.strokeCmds,
    rightSeg.strokeCmds,
    brCorner,
    downSeg.strokeCmds,
    blCorner,
    leftSeg.strokeCmds,
  ]
    .filter(Boolean)
    .join(" ");
  return { perimeterPath: `M ${pt(up, up.t0, 0)} ${body} Z`, lineJoin, marks };
}
