import type { ScopedThreadRef } from "@t3tools/contracts";
import { useEffect } from "react";

import { restoreFocusOnThreadEnter } from "../../lib/terminalFocus";

/** Restores thread focus as soon as the composer mounts. */
export function useFocusComposerOnThreadOpen(
  threadRef: ScopedThreadRef | null,
  root: HTMLElement | null,
  enabled: boolean,
  terminalOpen: boolean,
  focusComposer: () => void,
) {
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- restores DOM focus on thread entry and after the drawer opens or closes
  useEffect(() => {
    if (!threadRef || !enabled || !root) return;
    return restoreFocusOnThreadEnter(threadRef, {
      root,
      focusComposer: () => {
        // Keep focus on a sidebar row's or a tab's rename input or the draft project picker
        // trigger; a press in the thread may be the start of a selection.
        const active = root.ownerDocument.activeElement;
        if (
          active?.matches(
            "[data-sidebar-row] input, [data-z3-tabs] input, [data-draft-project-trigger]",
          )
        )
          return;
        if (root.matches(":active")) return;
        // Never pull focus into an unfocused pane, or out of an embed already focused in this one.
        if (root.closest("[data-z3-cell]:not([data-focused])") !== null) return;
        if (active !== null && root.contains(active)) return;
        focusComposer();
      },
    });
  }, [
    threadRef,
    root,
    enabled,
    // oxlint-disable-next-line react/exhaustive-effect-dependencies -- Drawer visibility changes also restore focus after explicit open/close actions.
    terminalOpen,
    focusComposer,
  ]);
}
