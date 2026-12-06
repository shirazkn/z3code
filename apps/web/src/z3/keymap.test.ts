import { compileResolvedKeybindingsConfig } from "@t3tools/shared/keybindings";
import { describe, expect, it } from "vite-plus/test";

import { embedShortcuts, remapStockKeys, resolveKey, type Mode, type Resolution } from "./keymap";

const MAC = "MacIntel";

function key(spec: string) {
  const parts = spec.split("+");
  const name = parts.pop()!;
  return {
    key: name,
    code: /^[a-z]$/.test(name) ? `Key${name.toUpperCase()}` : name,
    metaKey: parts.includes("cmd"),
    ctrlKey: parts.includes("ctrl"),
    shiftKey: parts.includes("shift"),
    altKey: parts.includes("alt"),
  };
}

const resolve = (mode: Mode, spec: string): Resolution => resolveKey(mode, key(spec), MAC);
const nextMode = (mode: Mode, spec: string) => {
  const r = resolve(mode, spec);
  return r.kind === "bind" ? r.bind.next : undefined;
};

describe("resolveKey", () => {
  it("enters a mode with its Cmd key and leaves it with the same key, Esc or Enter", () => {
    expect(nextMode("normal", "cmd+p")).toBe("pane");
    expect(nextMode("pane", "cmd+p")).toBe("normal");
    expect(nextMode("pane", "cmd+t")).toBe("tab");
    expect(nextMode("tab", "Escape")).toBe("normal");
    expect(nextMode("scroll", "Enter")).toBe("normal");
    expect(resolve("normal", "Escape").kind).toBe("pass");
  });

  it("swallows unbound keys in a mode and passes them in normal mode", () => {
    expect(resolve("pane", "z").kind).toBe("swallow");
    expect(resolve("normal", "z").kind).toBe("pass");
    // Option+arrows stay the text field's word moves.
    expect(resolve("normal", "alt+ArrowLeft").kind).toBe("pass");
    // Globe+arrow never reaches the sidebar's Home/End; left and right reach the next tab.
    const home = resolve("normal", "Home");
    expect(home.kind === "bind" && home.swallow).toBe(true);
    expect(home.kind === "bind" && home.bind.action).toEqual({
      do: "focus",
      dir: "left",
      orTab: true,
    });
    const up = resolve("normal", "PageUp");
    expect(up.kind === "bind" && up.bind.action).toEqual({ do: "focus", dir: "up" });
    const layout = resolve("normal", "alt+]");
    expect(layout.kind === "bind" && layout.bind.action).toEqual({ do: "swapLayout", step: 1 });
    // Alt+N while a pane is being made must not type a symbol.
    const direct = resolve("normal", "alt+n");
    expect(direct.kind === "bind" && direct.swallow).toBe(true);
    // Ctrl+[ steps tabs on a Mac only; elsewhere it is the stock Back chord.
    const back = resolve("normal", "ctrl+[");
    expect(back.kind === "bind" && back.bind.action).toEqual({ do: "stepTab", step: -1 });
    expect(resolveKey("normal", key("ctrl+["), "Linux x86_64").kind).toBe("pass");
    // Cmd+Up stays the text field's jump to the top.
    expect(resolve("normal", "cmd+ArrowUp").kind).toBe("pass");
  });

  it("keeps the dotfiles deltas: c splits right, r renames", () => {
    const c = resolve("pane", "c");
    expect(c.kind === "bind" && c.bind.action).toEqual({ do: "newPane", dir: "right" });
    const r = resolve("pane", "r");
    expect(r.kind === "bind" && r.bind.action).toEqual({ do: "renamePane" });
    // x settles and closes; s only closes.
    const x = resolve("pane", "x");
    expect(x.kind === "bind" && x.bind.action).toEqual({ do: "settlePane" });
    const s = resolve("pane", "s");
    expect(s.kind === "bind" && s.bind.action).toEqual({ do: "closePane" });
    // Tab mode does the same for every pane of the tab.
    const tabX = resolve("tab", "x");
    expect(tabX.kind === "bind" && tabX.bind.action).toEqual({ do: "settleTab" });
    const tabS = resolve("tab", "s");
    expect(tabS.kind === "bind" && tabS.bind.action).toEqual({ do: "stashTab" });
  });

  it("moves the border with h and Shift+H alike in resize mode", () => {
    for (const spec of ["h", "shift+H", "ArrowLeft"]) {
      const r = resolve("resize", spec);
      expect(r.kind === "bind" && r.bind.action).toEqual({ do: "nudge", dir: "left" });
    }
  });

  it("toggles the lock on F18 and passes every other key while locked", () => {
    expect(nextMode("pane", "F18")).toBe("locked");
    expect(nextMode("locked", "F18")).toBe("normal");
    expect(resolve("locked", "cmd+p").kind).toBe("pass");
  });
});

describe("remapStockKeys", () => {
  it("moves a stock command off a mode chord and leaves the rest", () => {
    const config = compileResolvedKeybindingsConfig([
      { key: "mod+p", command: "filePicker.toggle", when: "!terminalFocus" },
      { key: "mod+k", command: "commandPalette.toggle", when: "!terminalFocus" },
    ]);
    const [picker, palette] = remapStockKeys(config);
    expect(picker!.shortcut).toMatchObject({ key: "p", modKey: true, altKey: true });
    expect(picker!.whenAst).toEqual(config[0]!.whenAst);
    expect(palette).toBe(config[1]);
  });
});

describe("embedShortcuts", () => {
  it("lists normal, unlocked, mode, and lock chords and narrows to F18 while locked", () => {
    const mac = embedShortcuts(MAC, false);
    expect(mac.some((s) => s.key === "home" && !s.metaKey && !s.ctrlKey)).toBe(true);
    expect(mac.some((s) => s.key === "end" && !s.metaKey && !s.ctrlKey)).toBe(true);
    expect(mac.some((s) => s.key === "[" && s.modKey && s.shiftKey)).toBe(true);
    expect(mac.some((s) => s.key === "[" && s.ctrlKey && !s.modKey)).toBe(true);
    expect(mac.some((s) => s.key === "1" && s.modKey)).toBe(true);
    expect(mac.some((s) => s.key === "p" && s.modKey)).toBe(true);
    expect(mac.some((s) => s.key === "f18")).toBe(true);
    const linux = embedShortcuts("Linux x86_64", false);
    expect(linux.some((s) => s.key === "[" && s.ctrlKey && !s.modKey)).toBe(false);
    expect(embedShortcuts(MAC, true)).toEqual([
      { key: "f18", metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, modKey: false },
    ]);
  });
});
