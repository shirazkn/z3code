import { useLayoutEffect, useState, useSyncExternalStore } from "react";

import { observeResize } from "~/lib/observeResize";
import { type Direction, type Leaf, neighbor, type Rect, type Tab } from "./layout";
import {
  buildFramePaths,
  computeFrameGeometry,
  frameSpecFor,
  type EdgeNeighbor,
  type FrameGeometry,
} from "./paneFrameGeometry";

const DIRECTIONS: ReadonlyArray<Direction> = ["left", "right", "up", "down"];

// Lightweight subscription to `<html data-theme-id="..." class="dark">` so theme and appearance
// switches update the SVG frame spec immediately without coupling into theme hooks.
let rootSnapshot = "";
const rootListeners = new Set<() => void>();
let rootObserver: MutationObserver | null = null;

function readRootTheme(): string {
  if (typeof document === "undefined") return "|";
  const el = document.documentElement;
  return `${el.dataset.themeId ?? ""}|${el.classList.contains("dark") ? "dark" : "light"}`;
}

function subscribeRootTheme(listener: () => void): () => void {
  if (rootListeners.size === 0 && typeof document !== "undefined") {
    rootSnapshot = readRootTheme();
    rootObserver = new MutationObserver(() => {
      const next = readRootTheme();
      if (next === rootSnapshot) return;
      rootSnapshot = next;
      for (const fn of rootListeners) fn();
    });
    rootObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme-id", "class"],
    });
  }
  rootListeners.add(listener);
  return () => {
    rootListeners.delete(listener);
    if (rootListeners.size === 0 && rootObserver) {
      rootObserver.disconnect();
      rootObserver = null;
    }
  };
}

function getRootThemeSnapshot(): string {
  if (rootListeners.size === 0) return readRootTheme();
  return rootSnapshot;
}

function measureFrame(
  grid: HTMLDivElement,
  tab: Tab,
  cells: ReadonlyArray<Leaf>,
  all: Map<string, Rect>,
  expandOuterLeft: boolean,
): FrameGeometry | null {
  const gr = grid.getBoundingClientRect();
  if (gr.width < 4 || gr.height < 4) return null;

  const cellEl = grid.querySelector<HTMLElement>(
    `[data-z3-cell="${CSS.escape(tab.focusedPaneId)}"]`,
  );
  const fromFrac = all.get(tab.focusedPaneId);
  if (!cellEl && !fromFrac) return null;

  const cr = cellEl?.getBoundingClientRect();
  const cellLeft = cr ? cr.left - gr.left : fromFrac!.left * gr.width;
  const cellTop = cr ? cr.top - gr.top : fromFrac!.top * gr.height;
  const cellWidth = cr ? cr.width : fromFrac!.width * gr.width;
  const cellHeight = cr ? cr.height : fromFrac!.height * gr.height;

  const wrapper = grid.closest<HTMLElement>('[data-slot="sidebar-wrapper"]');
  const nativeWindowControls = wrapper?.hasAttribute("data-native-window-controls") ?? false;
  const sidebarCollapsed = wrapper?.getAttribute("data-sidebar-state") === "collapsed";

  const neighbors: EdgeNeighbor[] = [];
  for (const direction of DIRECTIONS) {
    const id = neighbor(tab, tab.focusedPaneId, direction);
    if (id === null) continue;
    const toEl = grid.querySelector<HTMLElement>(`[data-z3-cell="${CSS.escape(id)}"]`);
    const toFrac = all.get(id);
    if (!toEl && !toFrac) continue;
    const tr = toEl?.getBoundingClientRect();
    const toLeft = tr ? tr.left - gr.left : toFrac!.left * gr.width;
    const toTop = tr ? tr.top - gr.top : toFrac!.top * gr.height;
    const toRight = tr ? tr.right - gr.left : (toFrac!.left + toFrac!.width) * gr.width;
    const toBottom = tr ? tr.bottom - gr.top : (toFrac!.top + toFrac!.height) * gr.height;
    const across = direction === "left" || direction === "right";
    const mid = across
      ? (Math.max(cellTop, toTop) + Math.min(cellTop + cellHeight, toBottom)) / 2
      : (Math.max(cellLeft, toLeft) + Math.min(cellLeft + cellWidth, toRight)) / 2;
    neighbors.push({
      direction,
      mid,
      hue: cells.find((leaf) => leaf.id === id)?.hue,
    });
  }

  return computeFrameGeometry({
    cellLeft,
    cellTop,
    cellWidth,
    cellHeight,
    gridWidth: gr.width,
    gridHeight: gr.height,
    nativeWindowControls,
    sidebarCollapsed,
    expandOuterLeft,
    neighbors,
  });
}

function sameGeometry(a: FrameGeometry | null, b: FrameGeometry | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  if (
    Math.abs(a.left - b.left) > 0.05 ||
    Math.abs(a.top - b.top) > 0.05 ||
    Math.abs(a.width - b.width) > 0.05 ||
    Math.abs(a.height - b.height) > 0.05 ||
    a.radiusBR !== b.radiusBR ||
    a.radiusBL !== b.radiusBL
  ) {
    return false;
  }
  for (const dir of DIRECTIONS) {
    const ea = a.edges[dir];
    const eb = b.edges[dir];
    if (Boolean(ea) !== Boolean(eb)) return false;
    if (ea && eb && (Math.abs(ea.pos - eb.pos) > 0.05 || ea.hue !== eb.hue)) return false;
  }
  return true;
}

/**
 * Unified SVG frame owning the focused pane boundary, edge indicators, and macOS corners.
 */
export function PaneFrame({
  grid,
  tab,
  cells,
  all,
  active,
}: {
  /** State, not a ref: a parent's ref attaches after this child's layout effects on mount. */
  grid: HTMLDivElement | null;
  tab: Tab;
  cells: ReadonlyArray<Leaf>;
  all: Map<string, Rect>;
  active: boolean;
}) {
  const rootKey = useSyncExternalStore(subscribeRootTheme, getRootThemeSnapshot, () => "|");
  const [themeId = "", mode = "light"] = rootKey.split("|");
  const spec = frameSpecFor(themeId);
  const expandOuterLeft = Boolean(spec.expandLightOuterLeft && mode === "light");
  const focusedHue = cells.find((leaf) => leaf.id === tab.focusedPaneId)?.hue;

  const [geom, setGeom] = useState<FrameGeometry | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- measures laid-out DOM cell pixel rects synchronously before paint
  useLayoutEffect(() => {
    if (!active || !grid) return;

    const sync = () => {
      const next = measureFrame(grid, tab, cells, all, expandOuterLeft);
      setGeom((prev) => (sameGeometry(prev, next) ? prev : next));
    };

    sync();

    const observed: Element[] = [grid];
    const cellEl = grid.querySelector<HTMLElement>(
      `[data-z3-cell="${CSS.escape(tab.focusedPaneId)}"]`,
    );
    if (cellEl) observed.push(cellEl);
    const stopResize = observeResize(observed, sync);

    const wrapper = grid.closest<HTMLElement>('[data-slot="sidebar-wrapper"]');
    let mo: MutationObserver | null = null;
    if (wrapper) {
      mo = new MutationObserver(sync);
      mo.observe(wrapper, {
        attributes: true,
        attributeFilter: ["data-native-window-controls", "data-sidebar-state"],
      });
    }

    return () => {
      stopResize();
      mo?.disconnect();
    };
  }, [active, all, cells, expandOuterLeft, grid, tab]);

  if (!geom || geom.width < 4 || geom.height < 4) return null;

  const paths = buildFramePaths(geom, spec);
  const upFill = "var(--z3-frame-up-fill, var(--z3-band, var(--z3-pane)))";

  return (
    <div className="contents" data-z3-hints data-z3-hue={focusedHue}>
      <svg
        aria-hidden="true"
        data-z3-pane-frame=""
        width={geom.width}
        height={geom.height}
        viewBox={`0 0 ${geom.width} ${geom.height}`}
        style={{
          position: "absolute",
          left: geom.left,
          top: geom.top,
          width: geom.width,
          height: geom.height,
          zIndex: 2,
          pointerEvents: "none",
          overflow: "visible",
        }}
      >
        {/* 1. The pocket behind each fold, in the frame's own coordinate space. */}
        {paths.marks.map((mark) =>
          mark.fillPath ? (
            <path
              key={`fill-${mark.direction}`}
              d={mark.fillPath}
              fill={mark.direction === "up" ? upFill : "var(--z3-pane)"}
            />
          ) : null,
        )}

        {/* 2. Continuous focused pane boundary, folds included. */}
        {paths.perimeterPath ? (
          <path
            d={paths.perimeterPath}
            fill="none"
            stroke={spec.stroke}
            strokeWidth={spec.strokeWidth}
            strokeLinejoin={paths.lineJoin}
          />
        ) : null}

        {/* 3. Per-edge move hints: the default spec's inward pills, or an anchor for a fold. */}
        {paths.marks.map((mark) => (
          <g
            key={`mark-${mark.direction}`}
            data-z3-move-hint={mark.direction}
            data-z3-hue={spec.mark === "inward-pill" ? mark.hue : undefined}
          >
            {mark.fillPath ? <path d={mark.fillPath} fill="none" /> : null}
            {mark.pillPath ? <path d={mark.pillPath} fill="var(--z3-hint, var(--ring))" /> : null}
          </g>
        ))}
      </svg>
    </div>
  );
}
