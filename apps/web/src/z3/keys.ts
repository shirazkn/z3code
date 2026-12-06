import type { DesktopForwardedKeyEvent } from "@t3tools/contracts";
import { flushSync } from "react-dom";

import { focusPaneById, isHostActive, runAction } from "./actions";
import {
  hasEmbedFocus,
  isEmbeddedFrame,
  markEmbedFocused,
  OWN_KEYS,
  releaseEmbedFocus,
} from "./embedFocus";
import { setFirstKeyHandler } from "./firstKeyListener";
import { resolveKey, type Resolution } from "./keymap";
import { setMode, useZ3Store } from "./store";

// A held key must not repeat these.
const ONCE = new Set([
  "newPane",
  "newTab",
  "closePane",
  "closeTab",
  "settleTab",
  "stashTab",
  "breakPane",
]);

const GLOBE_TAB: Readonly<Record<string, 1 | -1>> = { BracketLeft: -1, BracketRight: 1 };

function onKeyDown(event: KeyboardEvent): void {
  if (event.isComposing || !isHostActive()) return;
  if (event.target instanceof Element && event.target.closest(OWN_KEYS)) return;
  const mode = useZ3Store.getState().mode;
  // Globe+[ ]: Globe is no chord modifier, so the keymap cannot name it.
  const globeStep = event.getModifierState("Fn") ? GLOBE_TAB[event.code] : undefined;
  const resolution: Resolution =
    globeStep !== undefined && mode === "normal"
      ? {
          kind: "bind",
          bind: { keys: [], action: { do: "stepTab", step: globeStep } },
          swallow: true,
        }
      : resolveKey(mode, event, navigator.platform);
  if (resolution.kind === "pass") return;
  // A search field keeps Home, End and Ctrl+arrows; the composer is not an input.
  const inField = event.target instanceof Element && event.target.matches("input, textarea");
  const plain = !event.altKey && !event.metaKey;
  if (mode === "normal" && inField && plain && resolution.kind === "bind" && resolution.bind.action)
    return;
  if (resolution.kind === "bind") {
    const { action, next } = resolution.bind;
    const fromEmbed = isEmbeddedFrame(document.activeElement) || hasEmbedFocus();
    if (action !== undefined && event.repeat && ONCE.has(action.do)) {
      // Swallowed below.
    } else if (action !== undefined) {
      // Rendered in the key's own task, so the focus cue makes the next frame.
      let acted = false;
      flushSync(() => {
        acted = runAction(action);
      });
      if (next !== undefined) setMode(next);
      // A plain normal-mode key with nothing to act on keeps its stock meaning.
      if (!acted && !resolution.swallow) return;
      if (fromEmbed && (isEmbeddedFrame(document.activeElement) || hasEmbedFocus())) {
        releaseEmbedFocus();
      }
    } else if (next !== undefined && !event.repeat) {
      setMode(next);
      // Entering a modal mode from an embed must pull focus back so the next key reaches z3.
      if (fromEmbed && next !== "normal" && next !== "locked") releaseEmbedFocus();
    }
  }
  event.preventDefault();
  event.stopImmediatePropagation();
}

export function dispatchForwardedHostKey(key: DesktopForwardedKeyEvent): void {
  const target = document.activeElement instanceof Element ? document.activeElement : window;
  target.dispatchEvent(new KeyboardEvent("keydown", { ...key, bubbles: true, cancelable: true }));
}

setFirstKeyHandler(onKeyDown);

if (typeof window !== "undefined") {
  const onEmbedFocus = () => {
    if (!isHostActive()) return;
    const active = document.activeElement;
    if (!isEmbeddedFrame(active)) return;
    markEmbedFocused();
    // Clicking an iframe in a passive pane never fires pointerdown in the host document.
    if (document.hasFocus()) {
      const leafId = active.closest<HTMLElement>("[data-z3-cell]:not([data-focused])")?.dataset
        .z3Cell;
      if (leafId) focusPaneById(leafId);
    }
  };
  window.addEventListener("blur", onEmbedFocus);
  window.addEventListener("focusin", onEmbedFocus, true);
  window.addEventListener(
    "pointerdown",
    (event) => {
      // Ignore synthetic pointerdowns (e.g. HostedBrowserWebview's popup-dismiss replay).
      if (!event.isTrusted || !isHostActive()) return;
      const active = document.activeElement;
      const activeIsEmbed = isEmbeddedFrame(active);
      if (!activeIsEmbed && !hasEmbedFocus()) return;
      if (activeIsEmbed && event.target === active) return;
      releaseEmbedFocus();
    },
    true,
  );
}
