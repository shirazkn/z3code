import { startTransition, useDeferredValue, useEffect, useState } from "react";

const waiting = new Set<() => void>();
let idle: number | null = null;

function scheduleNext() {
  if (idle !== null || waiting.size === 0) return;
  idle = requestIdleCallback(() => {
    idle = null;
    const [mount] = waiting;
    if (mount === undefined) return;
    waiting.delete(mount);
    startTransition(mount);
    scheduleNext();
  });
}

function whenIdle(mount: () => void): () => void {
  waiting.add(mount);
  scheduleNext();
  return () => waiting.delete(mount);
}

/**
 * True once a pane may mount its thread view. A shown pane mounts with the app, or in a deferred
 * render on a switch to it; hidden panes mount one at a time while the page is idle.
 */
export function useWarmMount(shown: boolean): boolean {
  const [mounted, setMounted] = useState(shown);
  const due = useDeferredValue(shown);
  if (due && !mounted) setMounted(true);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- waits for the page to be idle
  useEffect(() => (mounted ? undefined : whenIdle(() => setMounted(true))), [mounted]);
  return mounted;
}
