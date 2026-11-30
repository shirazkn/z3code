import { startTransition, useDeferredValue, useEffect, useState } from "react";

const waiting = new Map<() => void, number>();
let idle: number | null = null;

function scheduleNext() {
  if (idle !== null || waiting.size === 0) return;
  idle = requestIdleCallback(() => {
    idle = null;
    const [next] = [...waiting].toSorted((a, b) => a[1] - b[1]);
    if (next === undefined) return;
    waiting.delete(next[0]);
    startTransition(next[0]);
    scheduleNext();
  });
}

/** Runs `mount` in an idle period of its own, the lowest rank first. */
function whenIdle(mount: () => void, rank: number): () => void {
  waiting.set(mount, rank);
  scheduleNext();
  return () => waiting.delete(mount);
}

/**
 * True once a pane may mount its thread view. A shown pane mounts with the app, or in a deferred
 * render on a switch to it; hidden panes mount one at a time while the page is idle.
 */
export function useWarmMount(shown: boolean, rank: number): boolean {
  const [mounted, setMounted] = useState(shown);
  const due = useDeferredValue(shown);
  if (due && !mounted) setMounted(true);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- waits for the page to be idle
  useEffect(() => (mounted ? undefined : whenIdle(() => setMounted(true), rank)), [mounted, rank]);
  return mounted;
}

/** Two frames on, so the resize events of the last layout have run. */
export function afterResizeEvents(done: () => void) {
  requestAnimationFrame(() => requestAnimationFrame(() => startTransition(done)));
}
