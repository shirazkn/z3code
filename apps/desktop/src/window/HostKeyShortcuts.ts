import type { DesktopForwardedKeyEvent, KeybindingShortcut } from "@t3tools/contracts";
import { matchesKeybindingShortcut } from "@t3tools/shared/keybindings";
import type * as Electron from "electron";

const shortcutsByHost = new WeakMap<Electron.WebContents, ReadonlyArray<KeybindingShortcut>>();

export function setHostKeyShortcuts(
  contents: Electron.WebContents,
  shortcuts: ReadonlyArray<KeybindingShortcut>,
): void {
  shortcutsByHost.set(contents, shortcuts);
}

export function matchesHostKeyShortcut(
  contents: Electron.WebContents,
  input: Electron.Input,
  platform: NodeJS.Platform,
): boolean {
  const shortcuts = shortcutsByHost.get(contents);
  if (shortcuts === undefined || shortcuts.length === 0) return false;
  if (
    platform !== "darwin" &&
    input.control &&
    input.alt &&
    /^(?:[^a-zA-Z0-9]|Dead)$/u.test(input.key)
  ) {
    return false;
  }
  const event = {
    key: input.key,
    code: input.code,
    metaKey: input.meta,
    ctrlKey: input.control,
    shiftKey: input.shift,
    altKey: input.alt,
  };
  const shortcutPlatform = platform === "darwin" ? "MacIntel" : platform;
  return shortcuts.some((shortcut) => matchesKeybindingShortcut(event, shortcut, shortcutPlatform));
}

export function toForwardedKeyEvent(input: Electron.Input): DesktopForwardedKeyEvent {
  return {
    key: input.key,
    code: input.code,
    metaKey: input.meta,
    ctrlKey: input.control,
    shiftKey: input.shift,
    altKey: input.alt,
    repeat: input.isAutoRepeat,
  };
}
