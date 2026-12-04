import type { Direction } from "./layout";

export type FrameMarkKind =
  | "inward-pill"
  | "bevel"
  | "arch"
  | "vernier"
  | "step"
  | "diamond"
  | "ember"
  | "glass"
  | "bookmark"
  | "sprocket"
  | "gouache";

export interface FrameSpec {
  readonly strokeWidth: number;
  readonly mark: FrameMarkKind;
  readonly stroke: string;
  /** Optional second color for accents (two-tone glass rim, brass vernier, vermilion L-bracket). */
  readonly accent?: string;
  /** Optional third color (mural inner stone/ink spine). */
  readonly secondary?: string;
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
  gelato: { strokeWidth: 1, mark: "inward-pill", stroke: "var(--z3-vivid)" },
  phoenix: { strokeWidth: 1, mark: "ember", stroke: "var(--z3-frame-color)" },
  kida: {
    strokeWidth: 1,
    mark: "bevel",
    stroke: "var(--z3-split-b)",
    accent: "var(--z3-split-a)",
  },
  figure8: {
    strokeWidth: 1,
    mark: "arch",
    stroke: "var(--z3-frame)",
    accent: "var(--z3-mural-red)",
    secondary: "var(--z3-wall-hair)",
  },
  vanisher: {
    strokeWidth: 1,
    mark: "vernier",
    stroke: "var(--z3-chart-line)",
    accent: "var(--z3-gold-line)",
  },
  brat: {
    strokeWidth: 2,
    mark: "step",
    stroke: "var(--z3-band)",
    expandLightOuterLeft: true,
  },
  mdvln: { strokeWidth: 1.5, mark: "diamond", stroke: "var(--z3-frame)" },
  moonlight: { strokeWidth: 1.5, mark: "bookmark", stroke: "var(--z3-plum)" },
  boards: { strokeWidth: 2, mark: "sprocket", stroke: "var(--z3-print)" },
  louie: { strokeWidth: 1.5, mark: "gouache", stroke: "var(--z3-paint-frame)" },
  vegas: {
    strokeWidth: 1.5,
    mark: "glass",
    stroke: "var(--z3-rim-tl)",
    accent: "var(--z3-rim-br)",
  },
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
  readonly headerHeight: number;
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
  /** Exact Y offset of the focused `[data-chat-header]` top & bottom in local frame coordinates. */
  readonly headerTop: number;
  readonly headerBottom: number;
  readonly radiusBR: number;
  readonly radiusBL: number;
  readonly edges: Readonly<Partial<Record<Direction, FrameEdge>>>;
}

const MAC_WINDOW_RADIUS = 16;

/**
 * Computes the single unified frame box covering every 1px split seam and the 1px tab-bar rule,
 * plus exact local coordinates for the focused header bottom and all neighbor edge midpoints.
 */
export function computeFrameGeometry(input: FrameLayoutInput): FrameGeometry {
  const {
    cellLeft,
    cellTop,
    cellWidth,
    cellHeight,
    gridWidth,
    gridHeight,
    headerHeight,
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

  const headerTop = cellTop - top;
  const headerBottom = headerTop + headerHeight;

  const radiusBR = nativeWindowControls && outerBottom && outerRight ? MAC_WINDOW_RADIUS : 0;
  const radiusBL =
    nativeWindowControls && sidebarCollapsed && outerBottom && !innerLeft ? MAC_WINDOW_RADIUS : 0;

  const edges: Partial<Record<Direction, FrameEdge>> = {};
  for (const n of neighbors) {
    const pos = n.direction === "up" || n.direction === "down" ? n.mid - left : n.mid - top;
    edges[n.direction] = { direction: n.direction, pos, hue: n.hue };
  }

  return { left, top, width, height, headerTop, headerBottom, radiusBR, radiusBL, edges };
}

export interface FrameDot {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
  readonly opacity: number;
}

export interface FrameMarkRender {
  readonly direction: Direction;
  readonly hue: number | undefined;
  /** Interior pocket / doorway eraser path (filled with `--z3-pane` or `--z3-band`). */
  readonly fillPath?: string;
  /** Optional extra stroke(s) in `accent` color (e.g. vanisher brass vernier, vegas specular crest). */
  readonly accentPath?: string;
  readonly accentOpacity?: number;
  readonly accentWidth?: number;
  readonly accentCap?: "round" | "butt";
  /** Optional crisp vector dots (phoenix ember scatter, louie dry-brush bristle tooth). */
  readonly dots?: ReadonlyArray<FrameDot>;
  /** Optional filled inward pill path (`z3` and `gelato`). */
  readonly pillPath?: string;
}

export interface FrameRenderPaths {
  /** Primary continuous border path (includes all outward folds and open doorways). */
  readonly perimeterPath: string;
  readonly lineJoin: "miter" | "round";
  readonly lineCap: "butt" | "round";
  /** Secondary border path for two-tone rims (`vegas` bottom+right in `accent`). */
  readonly secondaryPerimeterPath?: string;
  /** Corner or header accent strokes anchored directly to the frame (`kida` L-bracket, `vanisher` L-tick). */
  readonly cornerAccentPath?: string;
  readonly cornerAccentWidth?: number;
  /** Vertical left mural spine paths (`figure8`: 3.5px outer crimson + 1.5px concentric inner ink). */
  readonly spineOuterPath?: string;
  readonly spineInnerPath?: string;
  /** Per-edge overlays (fills, vernier bars, ember dots, inward pills) tagged with `data-z3-move-hint`. */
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
  /** SVG path commands continuing from `(t0, 0)` to `(t1, 0)` (may include `M` for open doorways). */
  readonly strokeCmds: string;
  readonly mark?: FrameMarkRender;
}

/** Builds the path commands and auxiliary overlay for one edge according to `mark`. */
function buildEdge(ax: EdgeAxis, spec: FrameSpec): EdgeSegmentResult {
  const s = spec.strokeWidth / 2;
  // Interior fill extends 1px safely inside the focused pane so zero subpixel seam appears behind folds/doorways.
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

    case "bookmark": {
      const half = 6.2;
      const m = fitMid(ax, half);
      if (m === null) return { strokeCmds: `L ${pt(ax, ax.t1, 0)}` };
      const out = 3.75;
      const dip = 2.1;
      const a0 = m - half;
      const s0 = m - 4.5;
      const s1 = m + 4.5;
      const a1 = m + half;
      return {
        strokeCmds: `L ${pt(ax, a0, 0)} L ${pt(ax, s0, out)} L ${pt(ax, m, dip)} L ${pt(ax, s1, out)} L ${pt(ax, a1, 0)} L ${pt(ax, ax.t1, 0)}`,
        mark: {
          direction: ax.dir,
          hue: ax.hue,
          fillPath: `M ${pt(ax, a0, inner)} L ${pt(ax, a0, 0)} L ${pt(ax, s0, out)} L ${pt(ax, m, dip)} L ${pt(ax, s1, out)} L ${pt(ax, a1, 0)} L ${pt(ax, a1, inner)} Z`,
        },
      };
    }

    case "arch": {
      // `figure8`'s left edge is owned by the 5px concentric spine, not the 1px frame.
      if (ax.dir === "left") return { strokeCmds: "" };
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

    case "gouache": {
      const half = 8.5;
      const m = fitMid(ax, half);
      if (m === null) return { strokeCmds: `L ${pt(ax, ax.t1, 0)}` };
      const out = 3.75;
      const a0 = m - half;
      const a1 = m + half;
      const c = half * 0.5;
      const curve = `C ${pt(ax, a0 + c, 0)} ${pt(ax, m - c, out)} ${pt(ax, m, out)} C ${pt(ax, m + c, out)} ${pt(ax, a1 - c, 0)} ${pt(ax, a1, 0)}`;
      const dots: FrameDot[] = (
        [
          [-2.4, out + 0.25, 0.42],
          [-0.6, out + 0.65, 0.42],
          [1.2, out + 0.55, 0.38],
          [2.7, out + 0.1, 0.38],
        ] as const
      ).map(([da, dout, r]) => {
        const [cx, cy] = xy(ax, m + da, dout);
        return { cx, cy, r, opacity: 0.55 };
      });
      return {
        strokeCmds: `L ${pt(ax, a0, 0)} ${curve} L ${pt(ax, ax.t1, 0)}`,
        mark: {
          direction: ax.dir,
          hue: ax.hue,
          fillPath: `M ${pt(ax, a0, inner)} L ${pt(ax, a0, 0)} ${curve} L ${pt(ax, a1, inner)} Z`,
          dots,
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
      // Subtle outer specular crescent strictly along the protruding crest.
      const accentPath = [
        `M ${pt(ax, m - 4.4, out - 1.1)}`,
        `Q ${pt(ax, f0 - 0.9, out)} ${pt(ax, f0, out)}`,
        `L ${pt(ax, f1, out)}`,
        `Q ${pt(ax, f1 + 0.9, out)} ${pt(ax, m + 4.4, out - 1.1)}`,
      ].join(" ");
      return {
        strokeCmds: `L ${pt(ax, a0, 0)} ${lip} L ${pt(ax, ax.t1, 0)}`,
        mark: {
          direction: ax.dir,
          hue: ax.hue,
          fillPath: `M ${pt(ax, a0, inner)} L ${pt(ax, a0, 0)} ${lip} L ${pt(ax, a1, inner)} Z`,
          accentPath,
          accentWidth: 2.5,
          accentOpacity: 0.22,
          accentCap: "round",
        },
      };
    }

    case "sprocket": {
      // Exact 2px linewidth twin outward prongs with smooth rounded elbows (r=1.5) and rounded caps.
      const gapHalf = 4.25;
      const elbowR = 1.5;
      const out = 4; // cap center at +4; with strokeWidth=2 round cap, outer tip reaches +5 from centerline (+4 beyond outer edge)
      const m = fitMid(ax, gapHalf + elbowR + 1);
      if (m === null) return { strokeCmds: `L ${pt(ax, ax.t1, 0)}` };
      const b0 = m - gapHalf;
      const b1 = m + gapHalf;
      // Continuous border turns outward, ends cleanly with round cap, jumps across open doorway, resumes from round cap.
      const strokeCmds = [
        `L ${pt(ax, b0 - elbowR, 0)}`,
        `A ${elbowR} ${elbowR} 0 0 0 ${pt(ax, b0, elbowR)}`,
        `L ${pt(ax, b0, out)}`,
        `M ${pt(ax, b1, out)}`,
        `L ${pt(ax, b1, elbowR)}`,
        `A ${elbowR} ${elbowR} 0 0 0 ${pt(ax, b1 + elbowR, 0)}`,
        `L ${pt(ax, ax.t1, 0)}`,
      ].join(" ");
      // Erase only the seam strip across the open doorway so zero neighbor divider shows through.
      const fillPath = `M ${pt(ax, b0, inner)} L ${pt(ax, b0, s + 0.2)} L ${pt(ax, b1, s + 0.2)} L ${pt(ax, b1, inner)} Z`;
      return {
        strokeCmds,
        mark: { direction: ax.dir, hue: ax.hue, fillPath },
      };
    }

    case "vernier": {
      // Opens a 12.4px doorway in the 1px chart border with 1px brass rounded terminals and a
      // matching 1px rounded-cap brass vernier sight bar 2.5px outward toward the neighbor.
      const gapHalf = 6.2;
      const capLen = 2.3;
      const m = fitMid(ax, gapHalf + capLen);
      if (m === null) return { strokeCmds: `L ${pt(ax, ax.t1, 0)}` };
      const b0 = m - gapHalf;
      const b1 = m + gapHalf;
      // Break chart border cleanly just outside the brass terminals.
      const strokeCmds = `L ${pt(ax, b0 - capLen, 0)} M ${pt(ax, b1 + capLen, 0)} L ${pt(ax, ax.t1, 0)}`;
      const fillPath = `M ${pt(ax, b0, inner)} L ${pt(ax, b0, s + 0.2)} L ${pt(ax, b1, s + 0.2)} L ${pt(ax, b1, inner)} Z`;
      const accentPath = [
        `M ${pt(ax, b0 - capLen, 0)} L ${pt(ax, b0, 0)}`,
        `M ${pt(ax, b1, 0)} L ${pt(ax, b1 + capLen, 0)}`,
        `M ${pt(ax, m - 3.5, 2.5)} L ${pt(ax, m + 3.5, 2.5)}`,
      ].join(" ");
      return {
        strokeCmds,
        mark: {
          direction: ax.dir,
          hue: ax.hue,
          fillPath,
          accentPath,
          accentWidth: 1,
          accentCap: "round",
        },
      };
    }

    case "ember": {
      // Fractured 15px opening in the 1px ember/crimson border with crisp outward stipple pinpoints.
      const gapHalf = 7.5;
      const m = fitMid(ax, gapHalf + 1);
      if (m === null) return { strokeCmds: `L ${pt(ax, ax.t1, 0)}` };
      const b0 = m - gapHalf;
      const b1 = m + gapHalf;
      const strokeCmds = `L ${pt(ax, b0, 0)} M ${pt(ax, b1, 0)} L ${pt(ax, ax.t1, 0)}`;
      const fillPath = `M ${pt(ax, b0, inner)} L ${pt(ax, b0, s + 0.2)} L ${pt(ax, b1, s + 0.2)} L ${pt(ax, b1, inner)} Z`;
      const specks: readonly (readonly [number, number, number, number])[] = [
        [-5.2, 0.1, 0.55, 1],
        [-2.8, 0.6, 0.6, 0.95],
        [0.0, 0.2, 0.65, 1],
        [2.8, 0.7, 0.55, 0.95],
        [5.2, 0.1, 0.55, 1],
        [-4.4, 1.6, 0.6, 0.92],
        [-1.4, 2.1, 0.7, 1],
        [1.4, 1.8, 0.65, 0.96],
        [4.2, 1.5, 0.55, 0.9],
        [-3.0, 3.1, 0.55, 0.86],
        [-0.2, 3.5, 0.65, 0.92],
        [2.6, 3.2, 0.55, 0.85],
        [-1.6, 4.5, 0.48, 0.72],
        [1.1, 4.6, 0.5, 0.76],
      ];
      const dots: FrameDot[] = specks.map(([da, dout, r, opacity]) => {
        const [cx, cy] = xy(ax, m + da, dout);
        return { cx, cy, r, opacity };
      });
      return {
        strokeCmds,
        mark: { direction: ax.dir, hue: ax.hue, fillPath, dots },
      };
    }
  }
}

/** Builds the concentric two-tone vertical left mural spine (`figure8`: 3.5px crimson + 1.5px ink). */
function buildMuralSpine(geom: FrameGeometry): {
  readonly outerPath: string;
  readonly innerPath: string;
  readonly leftMark?: FrameMarkRender;
} {
  const { height: h, radiusBL, edges } = geom;
  const rBL = radiusBL > 0 ? Math.max(0, radiusBL - 1.75) : 0;
  const rBLInner = radiusBL > 0 ? Math.max(0, radiusBL - 4.25) : 0;
  const leftEdge = edges.left;
  const half = 10;
  const maxY = h - (radiusBL > 0 ? radiusBL : 0) - half - 4;
  const minY = half + 4;
  const mid = leftEdge && minY <= maxY ? Math.min(maxY, Math.max(minY, leftEdge.pos)) : null;

  if (mid === null) {
    const outerPath =
      rBL > 0
        ? `M 1.75 0 L 1.75 ${fmt(h - radiusBL)} A ${fmt(rBL)} ${fmt(rBL)} 0 0 0 ${fmt(radiusBL)} ${fmt(h - 1.75)}`
        : `M 1.75 0 L 1.75 ${fmt(h)}`;
    const innerPath =
      rBLInner > 0
        ? `M 4.25 0 L 4.25 ${fmt(h - radiusBL)} A ${fmt(rBLInner)} ${fmt(rBLInner)} 0 0 0 ${fmt(radiusBL)} ${fmt(h - 4.25)}`
        : `M 4.25 0 L 4.25 ${fmt(h)}`;
    return { outerPath, innerPath };
  }

  // Smooth cosine swell with exact normal-parallel inner 1.5px curve (2.5px center-to-center).
  const y0 = mid - half;
  const y1 = mid + half;
  const steps = 36;
  const outerPts: string[] = [];
  const innerPts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const y = y0 + (y1 - y0) * t;
    const swell = 0.5 * (1 - Math.cos(Math.PI * 2 * t));
    const dsDy = (Math.PI * Math.sin(Math.PI * 2 * t)) / (y1 - y0);
    // Outer crimson centerline sits at x = 1.75, swelling left (-X) by 3.8px to x = -2.05.
    const ox = 1.75 - 3.8 * swell;
    const dxDy = -3.8 * dsDy;
    const invLen = 1 / Math.hypot(dxDy, 1);
    // Inward unit normal (+X toward focused pane interior)
    const nx = invLen;
    const ny = -dxDy * invLen;
    outerPts.push(`${fmt(ox)} ${fmt(y)}`);
    innerPts.push(`${fmt(ox + nx * 2.5)} ${fmt(y + ny * 2.5)}`);
  }

  const outerEnd =
    rBL > 0
      ? `L 1.75 ${fmt(h - radiusBL)} A ${fmt(rBL)} ${fmt(rBL)} 0 0 0 ${fmt(radiusBL)} ${fmt(h - 1.75)}`
      : `L 1.75 ${fmt(h)}`;
  const innerEnd =
    rBLInner > 0
      ? `L 4.25 ${fmt(h - radiusBL)} A ${fmt(rBLInner)} ${fmt(rBLInner)} 0 0 0 ${fmt(radiusBL)} ${fmt(h - 4.25)}`
      : `L 4.25 ${fmt(h)}`;

  const outerPath = `M 1.75 0 L ${outerPts.join(" L ")} ${outerEnd}`;
  const innerPath = `M 4.25 0 L ${innerPts.join(" L ")} ${innerEnd}`;
  const fillPath = `M 6 ${fmt(y0)} L 0 ${fmt(y0)} L ${innerPts.join(" L ")} L 0 ${fmt(y1)} L 6 ${fmt(y1)} Z`;

  return {
    outerPath,
    innerPath,
    leftMark: { direction: "left", hue: leftEdge?.hue, fillPath },
  };
}

/**
 * Generates every SVG path for the focused pane boundary, edge move indicators, and header/corner
 * accents in one shared local pixel coordinate frame (`0..geom.width`, `0..geom.height`).
 */
export function buildFramePaths(geom: FrameGeometry, spec: FrameSpec): FrameRenderPaths {
  const { width: w, height: h, headerBottom, radiusBR, radiusBL } = geom;
  if (w < 4 || h < 4) {
    return { perimeterPath: "", lineJoin: "miter", lineCap: "butt", marks: [] };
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

  const lineJoin: "miter" | "round" =
    spec.mark === "bevel" ||
    spec.mark === "bookmark" ||
    spec.mark === "sprocket" ||
    spec.mark === "glass" ||
    spec.mark === "gouache"
      ? "round"
      : "miter";
  const lineCap: "butt" | "round" =
    spec.mark === "sprocket" || spec.mark === "ember" ? "round" : "butt";

  // Two-tone prismatic glass rim (`vegas`): top+left in `stroke`, bottom+right in `accent`.
  if (spec.mark === "glass") {
    const tlPath = [
      `M ${pt(left, left.t0, 0)}`,
      leftSeg.strokeCmds,
      `L ${pt(up, up.t0, 0)}`,
      upSeg.strokeCmds,
      `L ${fmt(w)} ${fmt(s)}`,
    ].join(" ");
    const brCorner =
      rBR > 0
        ? `A ${fmt(rBR)} ${fmt(rBR)} 0 0 1 ${pt(down, down.t0, 0)}`
        : `L ${pt(down, down.t0, 0)}`;
    const blCorner =
      rBL > 0 ? `A ${fmt(rBL)} ${fmt(rBL)} 0 0 1 ${pt(left, left.t0, 0)}` : `L 0 ${fmt(h - s)}`;
    const brPath = [
      `M ${fmt(w - s)} ${fmt(s)}`,
      rightSeg.strokeCmds,
      brCorner,
      downSeg.strokeCmds,
      blCorner,
    ].join(" ");
    return {
      perimeterPath: tlPath,
      secondaryPerimeterPath: brPath,
      lineJoin,
      lineCap,
      marks,
    };
  }

  // Painted left mural spine (`figure8`): open 3-sided 1px perimeter + 5px concentric left spine.
  if (spec.mark === "arch") {
    const brCorner =
      rBR > 0
        ? `A ${fmt(rBR)} ${fmt(rBR)} 0 0 1 ${pt(down, down.t0, 0)}`
        : `L ${pt(down, down.t0, 0)}`;
    const bottomEnd = rBL > 0 ? "" : `L 5 ${fmt(h - s)}`;
    const perimeterPath = [
      `M 5 ${fmt(s)}`,
      upSeg.strokeCmds,
      rightSeg.strokeCmds,
      brCorner,
      downSeg.strokeCmds,
      bottomEnd,
    ]
      .filter(Boolean)
      .join(" ");
    const spine = buildMuralSpine(geom);
    if (spine.leftMark) marks.push(spine.leftMark);
    return {
      perimeterPath,
      lineJoin,
      lineCap,
      spineOuterPath: spine.outerPath,
      spineInnerPath: spine.innerPath,
      marks,
    };
  }

  // Merge trailing subpath across top-left when open doorways (`M`) exist so `Z` never closes across a gap.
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
  let perimeterPath: string;
  if (body.includes(" M ")) {
    const segments = body.split(" M ");
    const first = segments[0]!;
    const last = segments[segments.length - 1]!;
    const middle = segments.slice(1, -1).map((seg) => `M ${seg}`);
    perimeterPath = [`M ${last} ${first}`, ...middle].join(" ");
  } else {
    perimeterPath = `M ${pt(up, up.t0, 0)} ${body} Z`;
  }

  // Theme corner/header accents anchored directly to `headerBottom` and `(0, 0)`.
  let cornerAccentPath: string | undefined;
  let cornerAccentWidth: number | undefined;
  if (spec.mark === "bevel") {
    // `kida`: 2px vermilion top-left L-bracket meeting the focused header's bottom rule to 0.0px.
    const armX = Math.min(64, w);
    const armY = Math.min(headerBottom, h);
    cornerAccentPath = `M 1 ${fmt(armY)} L 1 1 L ${fmt(armX)} 1`;
    cornerAccentWidth = 2;
  } else if (spec.mark === "vernier") {
    // `vanisher`: crisp 1.5px brass top-left chart corner L-tick (12px arms, clear of header text).
    const arm = Math.min(12, w, h);
    cornerAccentPath = `M 0.75 ${fmt(arm)} L 0.75 0.75 L ${fmt(arm)} 0.75`;
    cornerAccentWidth = 1.5;
  }

  return {
    perimeterPath,
    lineJoin,
    lineCap,
    ...(cornerAccentPath !== undefined && cornerAccentWidth !== undefined
      ? { cornerAccentPath, cornerAccentWidth }
      : {}),
    marks,
  };
}
