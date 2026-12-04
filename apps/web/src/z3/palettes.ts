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
    bg: "#040507",
    side: "#070a0e",
    fg: "#edf3f8",
    neutral: "#9db0c2",
    neutralHover: "#c2d2e0",
    onNeutral: "#06090d",
    selection: "#172430",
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

// Sunlit chalk-white plaster, matte charcoal ink, and a bold painted oxblood-crimson wall stripe.
const FIGURE8: PaletteTheme = {
  id: "figure8",
  label: "figure8",
  look: "mural",
  hues: ["#c42b23", "#dfd5d0", "#6e5a63", "#d49894"],
  dark: {
    bg: "#090708",
    side: "#0f0b0d",
    fg: "#f4ece7",
    neutral: "#bfaead",
    neutralHover: "#dcd0ce",
    onNeutral: "#0d090b",
    selection: "#341e21",
    shade: "#000000",
  },
  light: {
    bg: "#faf4ef",
    side: "#ede2dc",
    fg: "#161113",
    neutral: "#463437",
    neutralHover: "#221719",
    onNeutral: "#fcf8f5",
    selection: "#ead4cf",
    shade: "rgb(22 17 19 / 0.25)",
  },
};

// Deep oceanic cobalt navy, aged sea-chart parchment, and one brass-gold coin.
const VANISHER: PaletteTheme = {
  id: "vanisher",
  label: "vanisher",
  look: "dotted",
  hues: ["#4668a0", "#95a8c8", "#6d84b2", "#d6b268"],
  dark: {
    bg: "#040914",
    side: "#071021",
    fg: "#eaf0f9",
    neutral: "#9fb3d4",
    neutralHover: "#c4d4ee",
    onNeutral: "#071020",
    selection: "#182a4a",
    shade: "#000000",
  },
  light: {
    bg: "#edf1f8",
    side: "#ebe2ce",
    fg: "#111c30",
    neutral: "#34486e",
    neutralHover: "#213152",
    onNeutral: "#f7f9fd",
    selection: "#d2dced",
    shade: "rgb(17 28 48 / 0.3)",
  },
};

// One acid green at four tight strengths close enough to read as one flat sheet.
const BRAT: PaletteTheme = {
  id: "brat",
  label: "brat",
  look: "poster",
  hues: ["#8ace00", "#97d81c", "#7ec100", "#a2df34"],
  dark: {
    bg: "#040601",
    side: "#070a02",
    fg: "#edf7d8",
    neutral: "#74ae00",
    neutralHover: "#8cc814",
    onNeutral: "#060800",
    selection: "#213300",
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

// Stark archival silver-gelatin B&W with a vivid tangerine-orange graphic accent.
const MDVLN: PaletteTheme = {
  id: "mdvln",
  label: "mdvln",
  look: "print",
  hues: ["#ed7739", "#b8b8b8", "#8a8a8a", "#d6d6d6"],
  dark: {
    bg: "#040405",
    side: "#08080a",
    fg: "#f4f4f7",
    neutral: "#b6b6be",
    neutralHover: "#d8d8df",
    onNeutral: "#08080a",
    selection: "#2a2a30",
    shade: "#000000",
  },
  light: {
    bg: "#f4f4f6",
    side: "#e5e5e8",
    fg: "#0e0e11",
    neutral: "#303035",
    neutralHover: "#141417",
    onNeutral: "#f8f8fa",
    selection: "#d4d4d9",
    shade: "rgb(14 14 17 / 0.25)",
  },
};

// Deep oxblood and charred soot, with glowing ember sparks on dark or warm ash paper.
const PHOENIX: PaletteTheme = {
  id: "phoenix",
  label: "phoenix",
  look: "burn",
  hues: ["#c61912", "#ec5a35", "#91100a", "#ea9a61"],
  dark: {
    bg: "#060101",
    side: "#0b0202",
    fg: "#fceee0",
    neutral: "#d68e76",
    neutralHover: "#edb09a",
    onNeutral: "#0f0201",
    selection: "#420b07",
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
    bg: "#080512",
    side: "#0e081c",
    fg: "#ede8f6",
    neutral: "#a299d4",
    neutralHover: "#c2bbea",
    onNeutral: "#0b0616",
    selection: "#211940",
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
    bg: "#06050e",
    side: "#0c0918",
    fg: "#f0eadd",
    neutral: "#b2a4ca",
    neutralHover: "#cfc3e3",
    onNeutral: "#0b0816",
    selection: "#251c3d",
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
    bg: "#040f10",
    side: "#071616",
    fg: "#e2f2f0",
    neutral: "#76b4b0",
    neutralHover: "#9ed0cc",
    onNeutral: "#041616",
    selection: "#133a39",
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
    bg: "#050404",
    fg: "#eee9e4",
    neutral: "#baa99c",
    neutralHover: "#d4c7bc",
    onNeutral: "#0d0a08",
    selection: "#241d18",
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
    bg: "#0b0905",
    side: "#110e08",
    fg: "#f0eadc",
    neutral: "#b8b09c",
    neutralHover: "#d4cdb9",
    onNeutral: "#110e08",
    selection: "#2e271b",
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
  const cellOrHints = `:is([data-z3-cell], [data-z3-hints])[data-z3-hue]`;
  const light = `${root}:not(.dark) ${cellOrHints}`;
  const dark = `${root}.dark ${cellOrHints}`;
  return [
    `${root} { --z3-shade: ${theme.light.shade}; --z3-composer-drop: 0px; }`,
    `${root}.dark { --z3-shade: ${theme.dark.shade}; }`,
    ...theme.hues.map((hue, slot) => `${root} [data-z3-hue="${slot}"] { --z3-raw: ${hue}; }`),
    `${root} ${cellOrHints} {${PANE_RULES} }`,
    // Code and cards sit a shade off the pane's own ground, so they take its color: lighter in light
    // mode (syntax colors hold 4.5:1), a step up in dark mode.
    `${light} { --z3-well: color-mix(in oklab, var(--z3-pane), var(--z3-paper) 45%); --code-background: var(--z3-well); }`,
    `${dark} { --z3-well: color-mix(in oklab, var(--z3-pane), var(--foreground) 7%); --code-background: color-mix(in oklab, var(--z3-pane), var(--foreground) 5%); --contrast-input: color-mix(in oklab, var(--z3-pane), var(--foreground) 35%); }`,
    `${root} [data-z3-cell][data-z3-hue] { --secondary: var(--z3-well); --card: var(--z3-well); --muted: var(--z3-well); --accent: color-mix(in oklab, var(--z3-pane), var(--foreground) 8%); }`,
    // The diff surface resets its code color to the pane's ground; it takes the pane's code shade.
    `${root} [data-z3-cell] .diff-render-surface { --code-background: inherit; }`,
    // On black the accent and the vivid edge go light.
    `${dark} { --z3-accent: oklch(from var(--z3-pop) max(l, 0.74) min(c * 1.1, 0.16) h); --z3-vivid: oklch(from var(--z3-pop) clamp(0.7, l * 1.1, 0.84) min(c * 1.1, 0.16) h); --z3-spark: oklch(from var(--z3-pop) 0.72 min(c * 1.15, 0.16) h); }`,
    // The prompt box follows the pane's own palette: a light sheet in light mode, a step off the
    // pane's own ground in dark mode (looks may refine or paint an opaque surface over it).
    `${light} [data-slot="composer-shell"] { --chat-composer-glass-surface: var(--z3-paper); }`,
    `${dark} [data-slot="composer-shell"] { --chat-composer-glass-surface: color-mix(in oklab, var(--z3-pane), var(--foreground) 5%); }`,
    LOOKS[theme.look]({ root, light, dark }),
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
