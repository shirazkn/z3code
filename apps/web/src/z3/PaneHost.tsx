import { Navigate, useLocation, useRouter } from "@tanstack/react-router";
import {
  useDeferredValue,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { ThreadRouteView } from "../components/ThreadRouteView";
import { SidebarInset } from "../components/ui/sidebar";
import { ComposerHandleContext, useComposerHandleContext } from "../composerHandleContext";
import { cn } from "../lib/utils";
import type { ThreadRouteTarget } from "../threadRoutes";
import { dropPaneTarget, focusPaneById, locationOf, registerHost } from "./actions";
import { hasEmbedFocus, isEmbeddedFrame, releaseEmbedFocus } from "./embedFocus";
import { dispatchForwardedHostKey } from "./keys";
import {
  activeTab,
  type Direction,
  focusedLeaf,
  followRoute,
  keepRecent,
  leaves,
  type Leaf,
  nearestTabs,
  neighbor,
  type Rect,
  rects,
  stableOrder,
  type Tab,
  targetKey,
} from "./layout";
import { PaneArtifact } from "./PaneArtifact";
import { SettleBridge } from "./SettleBridge";
import { useZ3Store } from "./store";
import { TabStrip } from "./TabStrip";
import { TimelineReadyContext } from "./timelineReady";
import { afterResizeEvents, useWarmMount } from "./warmMount";
import "./z3.css";

const FULL: Rect = { left: 0, top: 0, width: 1, height: 1 };
const pct = (fraction: number) => `${fraction * 100}%`;

/** Tabs not yet seen keep the launch size, so a window resize or a sidebar drag skips them. */
function setUnseenSize(host: HTMLDivElement | null) {
  host?.style.setProperty("--z3-unseen-width", `${host.offsetWidth}px`);
  host?.style.setProperty("--z3-unseen-height", `${host.offsetHeight}px`);
}

/** Takes the place of the one stock thread view: one view per pane of the active tab. */
export function PaneHost({
  target,
  background,
}: {
  target: ThreadRouteTarget;
  background: boolean;
}) {
  const router = useRouter();
  const stored = useZ3Store((state) => state.layout);
  const routeKey = useZ3Store((state) => state.routeKey);
  const key = targetKey(target);
  // Derived in render, so the route's thread shows in its pane on the first frame.
  const layout = key === routeKey ? stored : followRoute(stored, target);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- commits the route's placement to the pane store
  useLayoutEffect(() => {
    if (key !== routeKey) useZ3Store.setState({ layout, routeKey: key });
  }, [key, layout, routeKey]);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- pane keys act only while the thread view shows
  useEffect(() => {
    if (background) return;
    registerHost(router);
    const unsubscribe = window.desktopBridge?.onHostKeyShortcut?.(dispatchForwardedHostKey);
    return () => {
      unsubscribe?.();
      registerHost(null);
    };
  }, [background, router]);

  const tab = activeTab(layout);

  // Derived in render: the tabs last shown stay mounted, so a switch back paints at once. The
  // tabs nearest the first one start in the list; their panes mount while the page is idle.
  const [recent, setRecent] = useState(() => nearestTabs(layout.tabs, tab.id));
  const kept = keepRecent(recent, tab.id, layout.tabs);
  if (kept !== recent) setRecent(kept);

  return (
    <SidebarInset
      className="h-svh min-h-0 overflow-hidden overscroll-y-none md:h-dvh"
      inert={background}
      data-z3-host
    >
      <SettleBridge />
      <TabStrip layout={layout} />
      <div ref={setUnseenSize} className="relative min-h-0 flex-1">
        {useStableOrder(layout.tabs)
          .filter((candidate) => kept.includes(candidate.id))
          .map((candidate) => (
            <TabGrid
              key={candidate.id}
              tab={candidate}
              active={candidate.id === tab.id}
              rank={kept.indexOf(candidate.id)}
              background={background}
            />
          ))}
      </div>
    </SidebarInset>
  );
}

/**
 * The items in the order they first came. Layout order would move DOM nodes when a tab or a pane
 * moves, and a moved scroller goes to its top.
 */
function useStableOrder<T extends { readonly id: string }>(items: ReadonlyArray<T>): T[] {
  const [order, setOrder] = useState<ReadonlyArray<string>>([]);
  const next = stableOrder(
    order,
    items.map((item) => item.id),
  );
  if (next !== order) setOrder(next);
  return next.map((id) => items.find((item) => item.id === id)!);
}

/** One tab's tiling. A tab that is not the active one stays mounted and out of sight. */
function TabGrid({
  tab,
  active,
  rank,
  background,
}: {
  tab: Tab;
  active: boolean;
  rank: number;
  background: boolean;
}) {
  const cells = useStableOrder(leaves(tab.root));
  const all = rects(tab.root);
  const multi = cells.length > 1;
  const [seen, setSeen] = useState(active);
  if (active && !seen) setSeen(true);
  return (
    <div
      data-z3-grid={active ? "" : undefined}
      data-z3-split={multi || undefined}
      // Content-visibility alone hides a seen tab from paint, focus and find; an inherited style
      // (inert, visibility) would restyle its panes on each switch. But it stops resize events, which
      // a list needs to open at its end, so a tab not yet seen lays out until its lists are ready.
      className={cn(
        "absolute",
        active
          ? "inset-0 z-1"
          : seen
            ? "inset-0 [content-visibility:hidden]"
            : "invisible top-0 left-0 h-(--z3-unseen-height) w-(--z3-unseen-width)",
      )}
    >
      {cells.map((leaf) => {
        const shown = leaf.id === tab.focusedPaneId;
        return (
          <PaneCell
            key={leaf.id}
            leaf={leaf}
            rect={tab.fullscreen && shown ? FULL : all.get(leaf.id)!}
            shown={shown}
            focused={active && shown}
            multi={multi}
            hidden={tab.fullscreen && !shown}
            background={background || !active}
            seen={seen}
            rank={rank}
          />
        );
      })}
      {/* Its own box: a sibling that comes and goes restyles the cells' :last-child matches. */}
      <div
        className="contents"
        data-z3-hints
        data-z3-hue={
          active && multi && !tab.fullscreen
            ? cells.find((leaf) => leaf.id === tab.focusedPaneId)?.hue
            : undefined
        }
      >
        {active && multi && !tab.fullscreen ? (
          <MoveHints tab={tab} cells={cells} all={all} />
        ) : null}
      </div>
    </div>
  );
}

const DIRECTIONS: ReadonlyArray<Direction> = ["left", "right", "up", "down"];

/**
 * On each side of the focused pane with a neighbor, draws a boundary move mark at the midpoint of
 * the shared edge (inward sliver in z3/flat, outward boundary notch/splat in palette looks): where
 * a focus move that way (`neighbor`, the keys' pick) lands.
 */
function MoveHints({
  tab,
  cells,
  all,
}: {
  tab: Tab;
  cells: ReadonlyArray<Leaf>;
  all: Map<string, Rect>;
}) {
  const from = all.get(tab.focusedPaneId);
  if (from === undefined) return null;
  return DIRECTIONS.map((direction) => {
    const id = neighbor(tab, tab.focusedPaneId, direction);
    const to = id === null ? undefined : all.get(id);
    if (to === undefined) return null;
    const across = direction === "left" || direction === "right";
    const mid = across
      ? (Math.max(from.top, to.top) + Math.min(from.top + from.height, to.top + to.height)) / 2
      : (Math.max(from.left, to.left) + Math.min(from.left + from.width, to.left + to.width)) / 2;
    const edge =
      direction === "left"
        ? from.left
        : direction === "right"
          ? from.left + from.width
          : direction === "up"
            ? from.top
            : from.top + from.height;
    return (
      <div
        key={direction}
        aria-hidden
        data-z3-move-hint={direction}
        data-z3-hue={cells.find((leaf) => leaf.id === id)?.hue}
        style={across ? { left: pct(edge), top: pct(mid) } : { left: pct(mid), top: pct(edge) }}
      />
    );
  });
}

function PaneCell({
  leaf,
  rect,
  shown,
  focused,
  multi,
  hidden,
  background,
  seen,
  rank,
}: {
  leaf: Leaf;
  rect: Rect;
  /** The tab's focused pane; `data-focused` marks it in a kept tab too, so a switch keeps it. */
  shown: boolean;
  focused: boolean;
  multi: boolean;
  hidden: boolean;
  background: boolean;
  seen: boolean;
  /** Its tab's place in the mount order. */
  rank: number;
}) {
  const composer = useComposerHandleContext();
  const mounted = useWarmMount(!background, rank);
  const [listReady, setListReady] = useState(false);
  const onListReady = () => afterResizeEvents(() => setListReady(true));
  const cell = useRef<HTMLDivElement>(null);
  // The focus cue paints at once; the thread views take their new role in a later render.
  const live = useDeferredValue(focused);
  const asleep = useDeferredValue(background);
  const ready = leaf.target !== null;
  const requested = useZ3Store((state) => state.focusRequest === leaf.id);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- moves DOM focus with the pane a key focused, in the frame that shows it, so the next key lands in it
  useLayoutEffect(() => {
    if (!requested || !focused || !ready || !mounted) return;
    useZ3Store.setState({ focusRequest: null });
    // Not the app-wide composer handle: until the deferred render it is the last pane's.
    const editor = cell.current?.querySelector<HTMLElement>('[data-testid="composer-editor"]');
    if (editor == null) return;
    if (isEmbeddedFrame(document.activeElement) || hasEmbedFocus()) releaseEmbedFocus();
    editor.focus({ preventScroll: true });
    const selection = getSelection();
    selection?.selectAllChildren(editor);
    selection?.collapseToEnd();
  }, [focused, mounted, ready, requested]);
  const claim = focused || background ? undefined : () => focusPaneById(leaf.id);
  return (
    <div
      ref={cell}
      data-z3-cell={leaf.id}
      data-z3-hue={leaf.hue}
      data-focused={shown || undefined}
      data-multi={multi || undefined}
      data-z3-inner-left={(!hidden && rect.left > 0) || undefined}
      data-z3-inner-top={(!hidden && rect.top > 0) || undefined}
      data-z3-outer-right={(!hidden && rect.left + rect.width > 0.999) || undefined}
      data-z3-outer-bottom={(!hidden && rect.top + rect.height > 0.999) || undefined}
      className={cn(
        "absolute flex min-h-0 min-w-0 flex-col overflow-hidden",
        hidden && "[clip-path:inset(50%)]",
        (hidden || (!seen && listReady)) && "[content-visibility:hidden]",
      )}
      style={{
        left: pct(rect.left),
        top: pct(rect.top),
        width: pct(rect.width),
        height: pct(rect.height),
      }}
      onPointerDownCapture={claim}
      onFocusCapture={claim}
    >
      {/* Only the focused pane's composer answers the app-wide composer handle. */}
      <ComposerHandleContext value={live ? composer : null}>
        {mounted && leaf.target?.kind === "server" ? (
          <PaneArtifact threadRef={leaf.target.threadRef} />
        ) : null}
        {!mounted ? null : leaf.target ? (
          <TimelineReadyContext value={onListReady}>
            <ThreadRouteView
              target={leaf.target}
              hidden={asleep}
              passive={!live}
              onUnavailable={() => dropPaneTarget(leaf.id)}
            />
          </TimelineReadyContext>
        ) : (
          <div className="m-auto text-muted-foreground text-xs">New thread</div>
        )}
      </ComposerHandleContext>
    </div>
  );
}

/** At launch, home reopens the focused pane's thread instead of starting a draft over it. */
export function Z3Home({ children }: { children: ReactNode }) {
  const atHome = useLocation({ select: (location) => location.pathname === "/" });
  const routeKey = useZ3Store((state) => state.routeKey);
  const target = useZ3Store((state) => focusedLeaf(state.layout)?.target ?? null);
  if (atHome && routeKey === null && target !== null) {
    const location = locationOf(target);
    return <Navigate to={location.to as never} params={location.params as never} replace />;
  }
  return children;
}
