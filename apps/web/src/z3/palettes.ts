import { LOOKS, type Look } from "./looks";

interface PaletteVariant {
  readonly bg: string;
  readonly fg: string;
  /** The neutral: it tints the sidebar and every fixed surface. */
  readonly neutral: string;
  readonly neutralHover: string;
  readonly onNeutral: string;
  readonly selection: string;
  /** The window's and the sidebar's own ground, where they are not a step off `bg`. */
  readonly ground?: string;
  readonly side?: string;
  /** The color of the hard, unblurred shadows. */
  readonly shade: string;
}

export interface PaletteTheme {
  readonly id: string;
  readonly label: string;
  readonly look: Look;
  /** The source's true colors, one per pane slot (`HUES` in layout.ts), in both modes. */
  readonly hues: readonly [string, string, string, string];
  readonly light: PaletteVariant;
  readonly dark: PaletteVariant;
}

// Snow and slate under a charred sky; glacier blue, and one loud red.
const KIDA: PaletteTheme = {
  id: "kida",
  label: "kida",
  look: "glitch",
  hues: ["#7f9ab0", "#2f6fb0", "#c9392f", "#a2603a"],
  dark: {
    bg: "#0d0b0a",
    fg: "#e6edf2",
    neutral: "#aebdcb",
    neutralHover: "#cdd9e3",
    onNeutral: "#0b1016",
    selection: "#22303d",
    shade: "#000000",
  },
  light: {
    bg: "#eef2f5",
    fg: "#101a23",
    neutral: "#3d4c5c",
    neutralHover: "#2a3642",
    onNeutral: "#f6f9fb",
    selection: "#d3dde6",
    shade: "rgb(17 26 35 / 0.3)",
  },
};

// Ink and red bands on a lavender wall, with a dusty rose.
const FIGURE8: PaletteTheme = {
  id: "figure8",
  label: "figure8",
  look: "mural",
  hues: ["#c63026", "#c4b3c3", "#8d7a92", "#d4a5a5"],
  dark: {
    bg: "#060507",
    fg: "#f6eef4",
    neutral: "#c9b9cb",
    neutralHover: "#e3d4dc",
    onNeutral: "#0d0b10",
    selection: "#3a2a33",
    shade: "#000000",
  },
  light: {
    bg: "#fbf7f5",
    side: "#f8f4f7",
    fg: "#0d0b10",
    neutral: "#2f2a30",
    neutralHover: "#131115",
    onNeutral: "#fbf7f5",
    selection: "#e3d4dc",
    shade: "rgb(13 11 16 / 0.3)",
  },
};

// Navy paper at three strengths, and one gold coin.
const VANISHER: PaletteTheme = {
  id: "vanisher",
  label: "vanisher",
  look: "dotted",
  hues: ["#5a6f97", "#9fabc0", "#7c8bab", "#d2b274"],
  dark: {
    bg: "#10182a",
    side: "#162033",
    fg: "#e9eef6",
    neutral: "#a9b5ca",
    neutralHover: "#cad3e2",
    onNeutral: "#0d1420",
    selection: "#2a3a5a",
    shade: "#000000",
  },
  light: {
    bg: "#edf0f5",
    fg: "#131c2d",
    neutral: "#38476a",
    neutralHover: "#27334f",
    onNeutral: "#f6f8fc",
    selection: "#d3dae8",
    shade: "rgb(16 24 40 / 0.3)",
  },
};

// One green, at four strengths close enough to read as one.
const BRAT: PaletteTheme = {
  id: "brat",
  label: "brat",
  look: "poster",
  hues: ["#8bcf00", "#a2dc2c", "#79bb00", "#b9e560"],
  dark: {
    bg: "#040600",
    fg: "#f1fadc",
    neutral: "#8bcf00",
    neutralHover: "#a2dc2c",
    onNeutral: "#070a00",
    selection: "#2c4200",
    shade: "#4f7600",
  },
  light: {
    bg: "#f1f9dc",
    ground: "#8bcf00",
    side: "#8bcf00",
    fg: "#070a00",
    neutral: "#141a02",
    neutralHover: "#000000",
    onNeutral: "#a2dc2c",
    selection: "#c5ec74",
    shade: "#070a00",
  },
};

// Silver greys between black and white; the orange is the one color.
const MDVLN: PaletteTheme = {
  id: "mdvln",
  label: "mdvln",
  look: "print",
  hues: ["#ed7739", "#b8b8b8", "#8a8a8a", "#d6d6d6"],
  dark: {
    bg: "#0c0c0c",
    side: "#151517",
    fg: "#f2f2f2",
    neutral: "#c9c9c9",
    neutralHover: "#e9e9e9",
    onNeutral: "#0e0e0e",
    selection: "#3a3a3a",
    shade: "#000000",
  },
  light: {
    bg: "#e9e9e9",
    side: "#dcdcde",
    fg: "#0e0e0e",
    neutral: "#37373a",
    neutralHover: "#1c1c1c",
    onNeutral: "#f4f4f4",
    selection: "#cfcfcf",
    shade: "rgb(14 14 14 / 0.3)",
  },
};

// Blood red to black, with scarlet and the pale orange of a flare.
const PHOENIX: PaletteTheme = {
  id: "phoenix",
  label: "phoenix",
  look: "burn",
  hues: ["#c61912", "#ec5a35", "#91100a", "#ea9a61"],
  dark: {
    bg: "#0b0201",
    fg: "#fff1e2",
    neutral: "#f0a58a",
    neutralHover: "#ffc4ac",
    onNeutral: "#140302",
    selection: "#5a0f0a",
    shade: "#000000",
  },
  light: {
    bg: "#fff0e4",
    ground: "#f68168",
    side: "#f68168",
    fg: "#190302",
    neutral: "#4a0d08",
    neutralHover: "#2b0504",
    onNeutral: "#ffeadb",
    selection: "#ffcdb5",
    shade: "rgb(25 3 2 / 0.4)",
  },
};

// Red flame and apricot on indigo and plum.
const VEGAS: PaletteTheme = {
  id: "vegas",
  label: "vegas",
  look: "dream",
  hues: ["#e6583a", "#6a66b0", "#a0709a", "#e3955a"],
  dark: {
    bg: "#080713",
    fg: "#ece8f4",
    neutral: "#aea8e0",
    neutralHover: "#cbc6f0",
    onNeutral: "#0d0b1c",
    selection: "#241f45",
    shade: "#000000",
  },
  light: {
    bg: "#f2f0fa",
    fg: "#15122a",
    neutral: "#484380",
    neutralHover: "#332f60",
    onNeutral: "#faf9fe",
    selection: "#dcd8f2",
    shade: "rgb(21 18 42 / 0.3)",
  },
};

// A blue moon, a red stamp, a green margin and a purple where ink overlaps, on black.
const MOONLIGHT: PaletteTheme = {
  id: "moonlight",
  label: "moonlight",
  look: "clipping",
  hues: ["#3a5a94", "#b82455", "#2f7d3c", "#6d4688"],
  dark: {
    bg: "#050506",
    side: "#101012",
    fg: "#ededea",
    neutral: "#b9b9b4",
    neutralHover: "#d8d8d3",
    onNeutral: "#0c0c0c",
    selection: "#2b3a5e",
    shade: "#000000",
  },
  light: {
    bg: "#e9e8e3",
    fg: "#131313",
    neutral: "#44443f",
    neutralHover: "#2b2b28",
    onNeutral: "#f6f5f1",
    selection: "#ccd4e6",
    shade: "rgb(19 19 19 / 0.3)",
  },
};

// One faded teal at four strengths.
const BOARDS: PaletteTheme = {
  id: "boards",
  label: "boards",
  look: "faded",
  hues: ["#51b3ab", "#8bd2d5", "#4eaa95", "#3e7886"],
  dark: {
    bg: "#071c1c",
    side: "#0c2727",
    fg: "#e6f6f4",
    neutral: "#8fcfca",
    neutralHover: "#b8e3df",
    onNeutral: "#06201f",
    selection: "#1b4f4d",
    shade: "#000000",
  },
  light: {
    bg: "#e4f6f4",
    ground: "#bfe6e4",
    side: "#a9dcda",
    fg: "#06211f",
    neutral: "#1d5552",
    neutralHover: "#123c3a",
    onNeutral: "#f2fdfc",
    selection: "#9fd8d6",
    shade: "rgb(6 33 31 / 0.3)",
  },
};

// Crayon pastels: sky, peach, mustard and coral.
const GELATO: PaletteTheme = {
  id: "gelato",
  label: "gelato",
  look: "flat",
  hues: ["#6cbff0", "#e2b498", "#d9b357", "#d0685c"],
  dark: {
    bg: "#090807",
    fg: "#f2ede8",
    neutral: "#d2c3b6",
    neutralHover: "#e6dbd1",
    onNeutral: "#14100d",
    selection: "#2e2620",
    shade: "#000000",
  },
  light: {
    bg: "#f7f3ee",
    fg: "#1c1712",
    neutral: "#544a42",
    neutralHover: "#3d352f",
    onNeutral: "#fbf8f4",
    selection: "#e8ddd2",
    shade: "#1c1712",
  },
};

// Lilac blossom, leaf, sand and a cool slate on gallery paper.
const LOUIE: PaletteTheme = {
  id: "louie",
  label: "louie",
  look: "gouache",
  hues: ["#a79ec8", "#8aa83a", "#cbab78", "#638da1"],
  dark: {
    bg: "#0f1014",
    side: "#191a1f",
    fg: "#f2efe4",
    neutral: "#c9c5b4",
    neutralHover: "#e2dfd0",
    onNeutral: "#121216",
    selection: "#34353f",
    shade: "#000000",
  },
  light: {
    bg: "#f4f2ea",
    fg: "#17180f",
    neutral: "#4d4b3c",
    neutralHover: "#37362a",
    onNeutral: "#faf9f4",
    selection: "#e0dccb",
    shade: "rgb(24 24 15 / 0.3)",
  },
};

export const PALETTE_THEMES: ReadonlyArray<PaletteTheme> = [
  KIDA,
  FIGURE8,
  VANISHER,
  BRAT,
  MDVLN,
  PHOENIX,
  VEGAS,
  MOONLIGHT,
  BOARDS,
  GELATO,
  LOUIE,
];

export function paletteOf(themeId: string): ReadonlyArray<string> | null {
  return PALETTE_THEMES.find((theme) => theme.id === themeId)?.hues ?? null;
}

// A pane's colors. Fills, tints and lines take `--z3-pop`, the true color with more chroma;
// `--z3-accent` is the same hue at a lightness text can use. Scoped to the theme: a `var()`
// of a missing hue would blank these variables in every other theme.
const ON = (color: string) => `oklch(from ${color} clamp(0, (0.58 - l) * 999, 1) 0 0)`;
const PANE_RULES = `
  --z3-pop: oklch(from var(--z3-raw) l min(c * 1.3, 0.3) h);
  --z3-accent: oklch(from var(--z3-pop) min(l, 0.43) min(c * 1.1, 0.16) h);
  --z3-vivid: oklch(from var(--z3-pop) min(l, 0.55) min(c * 1.1, 0.16) h);
  --z3-ink: oklch(from var(--z3-raw) 0.27 min(c * 0.15, 0.015) h);
  --z3-paper: oklch(from var(--z3-raw) 0.985 min(c * 0.12, 0.012) h);
  --primary: var(--z3-accent);
  --primary-foreground: ${ON("var(--z3-accent)")};
  --z3-spark: oklch(from var(--z3-pop) 0.56 min(c * 1.15, 0.16) h);
  --message-action: var(--z3-spark);
  --message-action-foreground: ${ON("var(--z3-spark)")};
  --message-action-hover: color-mix(in oklab, var(--z3-spark) 85%, var(--foreground));
  --info-foreground: var(--z3-accent);
  --context-chip-file: var(--z3-accent);
  --context-chip-mention: var(--z3-accent);
  --ring: var(--z3-vivid);
  --terminal-cursor: var(--z3-vivid);
  --z3-pane: color-mix(in oklab, var(--z3-pop) var(--z3-tint, 20%), var(--app-theme-canvas));
  --background: var(--z3-pane);
  --app-chrome-background: var(--z3-pane);
  --toolbar-background: var(--z3-pane);
  --message-surface: oklch(from color-mix(in oklab, var(--z3-pop) 22%, var(--z3-pane)) l min(c, 0.05) h);
  background-color: var(--z3-pane);`;

/** The theme's CSS: its colors, each pane's colors (`data-z3-hue`, PaneHost.tsx) and its look. */
export function paletteCss(theme: PaletteTheme): string {
  const root = `html[data-theme-id="${theme.id}"]`;
  const light = `${root}:not(.dark) [data-z3-cell][data-z3-hue]`;
  const dark = `${root}.dark [data-z3-cell][data-z3-hue]`;
  return [
    `${root} { --z3-shade: ${theme.light.shade}; --z3-composer-drop: 0px; }`,
    `${root}.dark { --z3-shade: ${theme.dark.shade}; }`,
    ...theme.hues.map((hue, slot) => `${root} [data-z3-hue="${slot}"] { --z3-raw: ${hue}; }`),
    `${root} [data-z3-cell][data-z3-hue] {${PANE_RULES} }`,
    // Code and cards sit a shade off the pane's own ground, so they take its color: lighter in light
    // mode (syntax colors hold 4.5:1), a step up in dark mode.
    `${light} { --z3-well: color-mix(in oklab, var(--z3-pane), var(--z3-paper) 45%); --code-background: var(--z3-well); }`,
    `${dark} { --z3-well: color-mix(in oklab, var(--z3-pane), var(--foreground) 7%); --code-background: color-mix(in oklab, var(--z3-pane), var(--foreground) 5%); --contrast-input: color-mix(in oklab, var(--z3-pane), var(--foreground) 35%); }`,
    `${root} [data-z3-cell][data-z3-hue] { --secondary: var(--z3-well); --card: var(--z3-well); --muted: var(--z3-well); --accent: color-mix(in oklab, var(--z3-pane), var(--foreground) 8%); }`,
    // The diff surface resets its code color to the pane's ground; it takes the pane's code shade.
    `${root} [data-z3-cell] .diff-render-surface { --code-background: inherit; }`,
    // On black the accent and the vivid edge go light.
    `${dark} { --z3-accent: oklch(from var(--z3-pop) max(l, 0.74) min(c * 1.1, 0.16) h); --z3-vivid: oklch(from var(--z3-pop) clamp(0.7, l * 1.1, 0.84) min(c * 1.1, 0.16) h); --z3-spark: oklch(from var(--z3-pop) 0.72 min(c * 1.15, 0.16) h); }`,
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue]:not([data-focused]) { filter: saturate(0.55); }`,
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-hue-line: inset 0 0 0 0.5px var(--z3-vivid); }`,
    LOOKS[theme.look]({ root, light, dark }),
    // The prompt box is a light sheet on the pane's color.
    `${light} [data-slot="composer-shell"] { --chat-composer-glass-surface: var(--z3-paper); }`,
    // The prompt box is the host, or its main surface under a banner; a banner casts no shadow.
    `${root} [data-slot="composer-host"]:not(:has([data-composer-banner-surface="attached"])), ${root} [data-chat-composer-main-surface] { --tw-shadow: var(--z3-composer-drop-x, 0px) var(--z3-composer-drop) 0 0 var(--z3-shade); }`,
    // Only the tab bar fades: a dark sidebar shade, black at its top (a flat theme has no fade).
    `${root}.dark [data-z3-host] { background-color: oklch(from var(--sidebar) calc(l * 0.8) c h); background-image: ${theme.look === "flat" || theme.look === "poster" ? "none" : "linear-gradient(to bottom, black, transparent var(--z3-bar))"}; background-size: auto; }`,
  ].join(" ");
}
