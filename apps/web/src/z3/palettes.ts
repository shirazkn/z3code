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

// Snow and slate under a cold alpine sky; glacier blue, and one crisp vermilion.
const KIDA: PaletteTheme = {
  id: "kida",
  label: "kida",
  look: "glitch",
  hues: ["#7f9ab0", "#2f6fb0", "#c9392f", "#a2603a"],
  dark: {
    bg: "#0a0e14",
    side: "#0f151e",
    fg: "#e6edf2",
    neutral: "#aebdcb",
    neutralHover: "#cdd9e3",
    onNeutral: "#0b1016",
    selection: "#22303d",
    shade: "#000000",
  },
  light: {
    bg: "#edf2f6",
    side: "#e4ecf2",
    fg: "#101a23",
    neutral: "#384b5e",
    neutralHover: "#253442",
    onNeutral: "#f6f9fb",
    selection: "#d3dde6",
    shade: "rgb(17 26 35 / 0.3)",
  },
};

// Sunlit lavender stucco, muted ink, and a whisper of oxblood red.
const FIGURE8: PaletteTheme = {
  id: "figure8",
  label: "figure8",
  look: "mural",
  hues: ["#b83a32", "#c4b3c3", "#8d7a92", "#cf9fa1"],
  dark: {
    bg: "#0b090f",
    side: "#110e17",
    fg: "#f4ecf3",
    neutral: "#c9b9cb",
    neutralHover: "#e3d4dc",
    onNeutral: "#0e0b12",
    selection: "#3a2a33",
    shade: "#000000",
  },
  light: {
    bg: "#f6f1f5",
    side: "#efe9ef",
    fg: "#110d15",
    neutral: "#3a3140",
    neutralHover: "#1c1721",
    onNeutral: "#faf7fa",
    selection: "#e3d4dc",
    shade: "rgb(17 13 21 / 0.25)",
  },
};

// Navy paper at three strengths, and one gold coin.
const VANISHER: PaletteTheme = {
  id: "vanisher",
  label: "vanisher",
  look: "dotted",
  hues: ["#5a6f97", "#9fabc0", "#7c8bab", "#d2b274"],
  dark: {
    bg: "#0c1424",
    side: "#0f182a",
    fg: "#e9eef6",
    neutral: "#a9b5ca",
    neutralHover: "#cad3e2",
    onNeutral: "#0d1420",
    selection: "#2a3a5a",
    shade: "#000000",
  },
  light: {
    bg: "#edf0f6",
    side: "#e4e9f2",
    fg: "#131c2d",
    neutral: "#38476a",
    neutralHover: "#27334f",
    onNeutral: "#f6f8fc",
    selection: "#d3dae8",
    shade: "rgb(16 24 40 / 0.3)",
  },
};

// One acid green at four tight strengths close enough to read as one flat sheet.
const BRAT: PaletteTheme = {
  id: "brat",
  label: "brat",
  look: "poster",
  hues: ["#8ace00", "#97d81c", "#7ec100", "#a2df34"],
  dark: {
    bg: "#050701",
    side: "#090d02",
    fg: "#f1fadc",
    neutral: "#8ace00",
    neutralHover: "#a2df34",
    onNeutral: "#070a00",
    selection: "#2c4200",
    shade: "#000000",
  },
  light: {
    bg: "#eef7d8",
    ground: "#8ace00",
    side: "#8ace00",
    fg: "#070a00",
    neutral: "#0b0f02",
    neutralHover: "#000000",
    onNeutral: "#97d81c",
    selection: "#c5ec74",
    shade: "#070a00",
  },
};

// Archival silver greys between black and white; the orange is the lone color mark.
const MDVLN: PaletteTheme = {
  id: "mdvln",
  label: "mdvln",
  look: "print",
  hues: ["#ed7739", "#b8b8b8", "#8a8a8a", "#d6d6d6"],
  dark: {
    bg: "#0b0b0c",
    side: "#121214",
    fg: "#f2f2f2",
    neutral: "#c9c9ce",
    neutralHover: "#e9e9ec",
    onNeutral: "#0e0e10",
    selection: "#3a3a3e",
    shade: "#000000",
  },
  light: {
    bg: "#f0f0f2",
    side: "#e6e6e9",
    fg: "#101012",
    neutral: "#343438",
    neutralHover: "#18181a",
    onNeutral: "#f6f6f7",
    selection: "#d4d4d8",
    shade: "rgb(16 16 18 / 0.25)",
  },
};

// Deep oxblood and charred soot, with glowing ember sparks on dark or warm ash paper.
const PHOENIX: PaletteTheme = {
  id: "phoenix",
  label: "phoenix",
  look: "burn",
  hues: ["#c61912", "#ec5a35", "#91100a", "#ea9a61"],
  dark: {
    bg: "#0a0201",
    side: "#120403",
    fg: "#fff1e2",
    neutral: "#f0a58a",
    neutralHover: "#ffc4ac",
    onNeutral: "#140302",
    selection: "#5a0f0a",
    shade: "#000000",
  },
  light: {
    bg: "#faf1ea",
    ground: "#efe0d6",
    side: "#ead8cc",
    fg: "#1a0402",
    neutral: "#5c110a",
    neutralHover: "#380704",
    onNeutral: "#fff2e8",
    selection: "#f5cdbc",
    shade: "rgb(26 4 2 / 0.35)",
  },
};

// Red flame and apricot on indigo and plum glass.
const VEGAS: PaletteTheme = {
  id: "vegas",
  label: "vegas",
  look: "dream",
  hues: ["#e6583a", "#6a66b0", "#a0709a", "#e3955a"],
  dark: {
    bg: "#090715",
    side: "#100d21",
    fg: "#ece8f4",
    neutral: "#aea8e0",
    neutralHover: "#cbc6f0",
    onNeutral: "#0d0b1c",
    selection: "#241f45",
    shade: "#000000",
  },
  light: {
    bg: "#f3f1fa",
    side: "#ebe8f7",
    fg: "#15122a",
    neutral: "#484380",
    neutralHover: "#332f60",
    onNeutral: "#faf9fe",
    selection: "#dcd8f2",
    shade: "rgb(21 18 42 / 0.3)",
  },
};

// Nocturnal plum, indigo, wine, and botanical pine on archival press stock.
const MOONLIGHT: PaletteTheme = {
  id: "moonlight",
  label: "moonlight",
  look: "clipping",
  hues: ["#3a5a94", "#b0325b", "#38724b", "#775096"],
  dark: {
    bg: "#07060b",
    side: "#110f19",
    fg: "#eeece8",
    neutral: "#c3b8d1",
    neutralHover: "#ddd4e8",
    onNeutral: "#0e0b14",
    selection: "#2d2542",
    shade: "#000000",
  },
  light: {
    bg: "#ececf2",
    side: "#e2e2ec",
    fg: "#13121a",
    neutral: "#493963",
    neutralHover: "#332549",
    onNeutral: "#f6f5fa",
    selection: "#d5d2e6",
    shade: "rgb(19 18 26 / 0.25)",
  },
};

// Sun-bleached vintage teal at four warm-washed strengths.
const BOARDS: PaletteTheme = {
  id: "boards",
  label: "boards",
  look: "faded",
  hues: ["#56aba5", "#86c4c6", "#58a290", "#497b87"],
  dark: {
    bg: "#061919",
    side: "#0b2323",
    fg: "#e6f6f4",
    neutral: "#8fcfca",
    neutralHover: "#b8e3df",
    onNeutral: "#06201f",
    selection: "#1b4f4d",
    shade: "#000000",
  },
  light: {
    bg: "#eaf4f1",
    ground: "#d2e7e3",
    side: "#c7e0dc",
    fg: "#072220",
    neutral: "#1e5451",
    neutralHover: "#133b39",
    onNeutral: "#f4fbf9",
    selection: "#b0d9d4",
    shade: "rgb(7 34 32 / 0.28)",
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

// Lilac blossom, leaf, sand and cool slate gouache on warm studio linen.
const LOUIE: PaletteTheme = {
  id: "louie",
  label: "louie",
  look: "gouache",
  hues: ["#a79ec8", "#8aa83a", "#cbab78", "#638da1"],
  dark: {
    bg: "#100f0d",
    side: "#191714",
    fg: "#f2efe4",
    neutral: "#ccc6b4",
    neutralHover: "#e4dfd0",
    onNeutral: "#14130f",
    selection: "#36332b",
    shade: "#000000",
  },
  light: {
    bg: "#f3efe5",
    side: "#ece7da",
    fg: "#17180f",
    neutral: "#4b4838",
    neutralHover: "#353327",
    onNeutral: "#faf9f4",
    selection: "#e0dccb",
    shade: "rgb(24 24 15 / 0.28)",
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
  const defaultFrameWidth = theme.look === "flat" ? "0.5px" : "1px";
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
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-hue-line: inset 0 0 0 ${defaultFrameWidth} var(--z3-vivid); }`,
    LOOKS[theme.look]({ root, light, dark }),
    // The prompt box is a light sheet on the pane's color.
    `${light} [data-slot="composer-shell"] { --chat-composer-glass-surface: var(--z3-paper); }`,
    // The prompt box is the host, or its main surface under a banner; a banner casts no shadow.
    `${root} [data-slot="composer-host"]:not(:has([data-composer-banner-surface="attached"])), ${root} [data-chat-composer-main-surface] { --tw-shadow: var(--z3-composer-drop-x, 0px) var(--z3-composer-drop) 0 0 var(--z3-shade); }`,
    ...(theme.look === "flat"
      ? []
      : [
          // Inactive composers drop their shadow and soften their outline so only the focused prompt leads.
          `${root} [data-z3-split] [data-z3-cell]:not([data-focused]) :is([data-slot="composer-host"], [data-chat-composer-main-surface]) { box-shadow: none; }`,
          `${root} [data-z3-split] [data-z3-cell]:not([data-focused]) :is([data-slot="composer-host"], [data-chat-composer-main-surface])::after { border-color: color-mix(in oklab, var(--foreground) 12%, transparent); }`,
        ]),
    // The dark tab bar takes the sidebar's own ground with a quiet top vignette (flat/poster stay crisp).
    `${root}.dark [data-z3-host] { background-color: ${theme.look === "flat" ? "oklch(from var(--sidebar) calc(l * 0.8) c h)" : "var(--sidebar)"}; background-image: ${theme.look === "flat" || theme.look === "poster" ? "none" : "linear-gradient(to bottom, rgb(0 0 0 / 0.32), transparent var(--z3-bar))"}; background-size: auto; }`,
  ].join(" ");
}
