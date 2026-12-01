import type { ThemeColors, ThemeDefinition } from "@t3tools/shared/themePalettes";

import { readThemePreference, refreshTheme, setAppearanceMode, setTheme } from "../hooks/useTheme";
import {
  createVividThemeColors,
  getCustomThemes,
  installCustomTheme,
  readableThemeColorOn,
  removeCustomThemes,
  updateCustomTheme,
} from "../themePalette";
import { PALETTE_THEMES, paletteCss, type PaletteTheme } from "./palettes";
import { bakeTextures } from "./textures";

export const Z3_THEME_ID = "z3";
/** Raise with every palette change, so stored copies update. */
const THEME_VERSION = 50;
const ADOPTED_KEY = "z3code:theme-adopted";
const SELECTED_KEY = "z3code:theme-selected";
/** Raise to select the z3 theme again on every install. */
const SELECT_VERSION = "1";

interface Palette {
  readonly bg: string;
  readonly fg: string;
  /** Tints every surface and border. */
  readonly tint: string;
  /** Buttons, the active tab and the mode label. */
  readonly accent: string;
  readonly onAccent: string;
  readonly accentHover: string;
  /** The focus ring and highlights; with `accent` it colors the theme's preview in Settings. */
  readonly second: string;
  readonly onSecond: string;
  readonly cursor: string;
  readonly selection: string;
  readonly ground?: string | undefined;
  readonly side?: string | undefined;
}

/** Muted and status text's contrast on the ground; a pane's tint takes it toward 4.5, a light faded pane's opacity (z3.css) to 3. */
const MUTED_CONTRAST = 7.5;

/** Theme colors are literal: the app rejects `color-mix()`. */
function mixHex(from: string, to: string, share: number): string {
  const channel = (hex: string, at: number) => Number.parseInt(hex.slice(at, at + 2), 16);
  const mixed = [1, 3, 5].map((at) =>
    Math.round(channel(from, at) * (1 - share) + channel(to, at) * share),
  );
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

/** The sidebar's colors on a ground of its own; its rows are that ground, inked. */
function sidebarColors(appearance: "light" | "dark", side: string, tint: string, ink: string) {
  const { sidebarMutedForeground } = createVividThemeColors(appearance, side, tint);
  const inked = (share: number) => mixHex(side, ink, share / 100);
  return {
    sidebar: side,
    sidebarForeground: ink,
    sidebarMutedForeground,
    sidebarControlSurface: inked(8),
    sidebarRowHover: inked(7),
    sidebarRowActive: inked(13),
    sidebarRowSelected: inked(15),
    sidebarBorder: inked(20),
  };
}

// The app icon's colors (assets/z3/app-icon.svg): teal ground, cream ink, one amber accent.
function fromIcon(appearance: "light" | "dark", palette: Palette): ThemeColors {
  const { bg, ground = bg, side } = palette;
  const vivid = createVividThemeColors(appearance, bg, palette.tint);
  // Text stands on both grounds; the bolder one asks for more.
  const readable = (color: string) => readableThemeColorOn(color, ground, MUTED_CONTRAST);
  return {
    ...vivid,
    canvas: ground,
    chrome: ground,
    toolbar: ground,
    ...(side === undefined ? {} : sidebarColors(appearance, side, palette.tint, palette.fg)),
    mutedForeground: readable(vivid.mutedForeground),
    placeholder: readable(vivid.placeholder),
    secondaryLabel: readable(vivid.secondaryLabel),
    warningForeground: readable(vivid.warningForeground),
    errorForeground: readable(vivid.errorForeground),
    text: palette.fg,
    accent: palette.second,
    accentForeground: palette.onSecond,
    focus: palette.second,
    update: palette.second,
    messageAction: palette.accent,
    messageActionForeground: palette.onAccent,
    messageActionHover: palette.accentHover,
    terminalBackground: palette.bg,
    terminalForeground: palette.fg,
    terminalCursor: palette.cursor,
    terminalSelection: palette.selection,
  };
}

const DARK = fromIcon("dark", {
  bg: "#020706",
  fg: "#f3e9d2",
  tint: "#3f9c86",
  accent: "#e3a94f",
  onAccent: "#1b1305",
  accentHover: "#f0bb62",
  second: "#5fc7ae",
  onSecond: "#04130f",
  cursor: "#e3a94f",
  selection: "#17382f",
});
const LIGHT = fromIcon("light", {
  bg: "#fbf4e2",
  fg: "#16302a",
  tint: "#2fa58a",
  accent: "#b84a0c",
  onAccent: "#fffaf0",
  accentHover: "#a3410a",
  second: "#128a73",
  onSecond: "#fffaf0",
  cursor: "#b84a0c",
  selection: "#f6d9bd",
});

const fontCss = (id: string) =>
  `html[data-theme-id="${id}"] { --font-mono: "IosevkaTermSlab NFM", "Iosevka Term Slab", "Iosevka Term", ui-monospace, monospace; }`;

const Z3_THEME: ThemeDefinition = {
  id: Z3_THEME_ID,
  label: "z3",
  appearance: "dark",
  colors: DARK,
  variants: { light: LIGHT, dark: DARK },
  css: fontCss(Z3_THEME_ID),
};

/** Fixed surfaces take the palette's neutral; the theme's CSS colors each pane. */
function fromPalette(theme: PaletteTheme): ThemeDefinition {
  const colors = (appearance: "light" | "dark") => {
    const variant = theme[appearance];
    return fromIcon(appearance, {
      bg: variant.bg,
      fg: variant.fg,
      tint: variant.neutral,
      accent: variant.neutral,
      onAccent: variant.onNeutral,
      accentHover: variant.neutralHover,
      second: variant.neutral,
      onSecond: variant.onNeutral,
      cursor: variant.neutral,
      selection: variant.selection,
      ground: variant.ground,
      side: variant.side,
    });
  };
  const dark = colors("dark");
  return {
    id: theme.id,
    label: theme.label,
    appearance: "dark",
    colors: dark,
    variants: { light: colors("light"), dark },
    css: `${fontCss(theme.id)} ${paletteCss(theme)}`,
  };
}

/** In Settings order. */
const THEMES: ReadonlyArray<ThemeDefinition> = [Z3_THEME, ...PALETTE_THEMES.map(fromPalette)];

/** Installs the fork's themes and selects the z3 theme once per `SELECT_VERSION`; later choices stay. */
export function adoptZ3Theme(): void {
  try {
    installThemes();
    selectZ3Theme();
    bakeWithTheme();
  } catch (error) {
    console.warn("[z3] theme not installed; stock theme stays", error);
  }
}

/** Draws a theme's textures when it is first shown. */
function bakeWithTheme(): void {
  const root = document.documentElement;
  const bake = () => {
    const css = THEMES.find((theme) => theme.id === root.dataset.themeId)?.css ?? "";
    bakeTextures(css).catch((error: unknown) =>
      console.warn("[z3] textures not drawn; panes show plain grounds", error),
    );
  };
  new MutationObserver(bake).observe(root, { attributeFilter: ["data-theme-id"] });
  bake();
}

function installThemes(): void {
  if (Number(window.localStorage.getItem(ADOPTED_KEY) ?? 0) === THEME_VERSION) return;
  const installed = new Set(getCustomThemes().map((theme) => theme.id));
  for (const theme of THEMES) {
    if (installed.has(theme.id)) updateCustomTheme(theme);
    else installCustomTheme(theme);
  }
  removeRetiredThemes();
  refreshTheme();
  window.localStorage.setItem(ADOPTED_KEY, String(THEME_VERSION));
}

/** Uninstalls palette themes the fork no longer ships; a user's own themes stay. */
function removeRetiredThemes(): void {
  const shipped = new Set(THEMES.map((theme) => theme.id));
  // `paletteCss` writes this selector, so it marks a theme the fork installed.
  const retired = getCustomThemes()
    .filter((theme) => !shipped.has(theme.id) && theme.css?.includes("[data-z3-cell]"))
    .map((theme) => theme.id);
  if (retired.length === 0) return;
  const selected = readThemePreference();
  removeCustomThemes(retired);
  console.info("[z3] removed retired palette themes", retired);
  if (retired.includes(selected)) setTheme(Z3_THEME_ID);
}

function selectZ3Theme(): void {
  const selected = window.localStorage.getItem(SELECTED_KEY);
  if (selected === SELECT_VERSION) return;
  // The first launch follows the system appearance, as Ghostty does; later ones keep the mode.
  if (!(setTheme(Z3_THEME_ID) && (selected !== null || setAppearanceMode("system")))) {
    console.warn("[z3] theme installed but not selected; it retries next launch");
    return;
  }
  window.localStorage.setItem(SELECTED_KEY, SELECT_VERSION);
}
