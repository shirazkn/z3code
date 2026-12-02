import { embedShortcuts } from "./keymap";

// Dialogs, menus, lists and the terminal keep their keys (Home, End, Escape, mode keys).
export const OWN_KEYS =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"], .xterm';

export function isEmbeddedFrame(element: Element | null): element is HTMLElement {
  if (!(element instanceof HTMLElement)) return false;
  return element.tagName === "IFRAME" || element.tagName === "WEBVIEW";
}

// Tracks whether focus recently entered an iframe/webview so a click outside still requests
// native focus release even if the host DOM updated activeElement without clearing OOPIF focus.
let embedHadFocus = false;

export function markEmbedFocused(): void {
  embedHadFocus = true;
}

export function hasEmbedFocus(): boolean {
  return embedHadFocus;
}

/** Pulls keyboard focus out of an iframe or Electron webview back to the host window. */
export function releaseEmbedFocus(): void {
  embedHadFocus = false;
  const active = document.activeElement;
  if (isEmbeddedFrame(active)) active.blur();
  window.focus();
  void window.desktopBridge?.focusMainFrame?.().catch(() => undefined);
}

let suspendCount = 0;
let lastHostActive = false;
let lastLocked = false;
let lastSentKey: string | null = null;

function pushDesktopEmbedShortcuts(): void {
  const setShortcuts = window.desktopBridge?.setHostKeyShortcuts;
  if (!setShortcuts) return;
  const stateKey = !lastHostActive || suspendCount > 0 ? "off" : lastLocked ? "locked" : "normal";
  if (stateKey === lastSentKey) return;
  lastSentKey = stateKey;
  const shortcuts =
    stateKey === "off" ? [] : embedShortcuts(navigator.platform, stateKey === "locked");
  void setShortcuts(shortcuts).catch(() => {
    lastSentKey = null;
  });
}

export function syncDesktopEmbedShortcuts(hostActive: boolean, locked: boolean): void {
  lastHostActive = hostActive;
  lastLocked = locked;
  pushDesktopEmbedShortcuts();
}

/** Suspends Electron subframe shortcut forwarding while a modal dialog owns an embed. */
export function suspendEmbedShortcuts(): () => void {
  suspendCount += 1;
  pushDesktopEmbedShortcuts();
  return () => {
    suspendCount = Math.max(0, suspendCount - 1);
    pushDesktopEmbedShortcuts();
  };
}
