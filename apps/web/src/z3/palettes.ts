interface PaletteVariant {
  readonly bg: string;
  readonly fg: string;
  /** The neutral: it tints the sidebar and every fixed surface. */
  readonly neutral: string;
  readonly neutralHover: string;
  readonly onNeutral: string;
  readonly selection: string;
  /** The color of the hard, unblurred shadows. */
  readonly shade: string;
}

/** How a dark pane carries its color (`DARK_LOOKS`); light panes always tint. */
type DarkLook = "tint" | "ink" | "spot" | "haze" | "band" | "neon";

export interface PaletteTheme {
  readonly id: string;
  readonly label: string;
  readonly look: DarkLook;
  /** The source's true colors, one per pane slot (`HUES` in layout.ts), in both modes. */
  readonly hues: readonly [string, string, string, string];
  readonly light: PaletteVariant;
  readonly dark: PaletteVariant;
}

// One lightness band; the cold pair and the ochre stay muted, so the red is the one loud note.
const KIDA: PaletteTheme = {
  id: "kida",
  label: "kida",
  look: "ink",
  hues: ["#7ca6b4", "#5782bb", "#c74b43", "#af7940"],
  dark: {
    bg: "#05070a",
    fg: "#e4ebf1",
    neutral: "#b4c1cf",
    neutralHover: "#d3dce5",
    onNeutral: "#0a0f16",
    selection: "#1c2733",
    shade: "#000000",
  },
  light: {
    bg: "#f2f5f7",
    fg: "#111a23",
    neutral: "#3d4c5c",
    neutralHover: "#2a3642",
    onNeutral: "#f6f9fb",
    selection: "#d5dee6",
    shade: "rgb(17 26 35 / 0.3)",
  },
};

// Red on bone and soot: the red pair is the only color.
const FIGURE8: PaletteTheme = {
  id: "figure8",
  label: "figure8",
  look: "spot",
  hues: ["#d1483d", "#a8594d", "#bdb3a8", "#8f8a86"],
  dark: {
    bg: "#0a0707",
    fg: "#efe9e4",
    neutral: "#c9c0b8",
    neutralHover: "#e2dbd4",
    onNeutral: "#120d0c",
    selection: "#2b201e",
    shade: "#000000",
  },
  light: {
    bg: "#f5f1ec",
    fg: "#1a1413",
    neutral: "#4a4340",
    neutralHover: "#342e2c",
    onNeutral: "#faf7f3",
    selection: "#e4dbd3",
    shade: "rgb(26 20 19 / 0.3)",
  },
};

// Open water: two sea tones, a haze blue, and sand as the one warm note.
const VANISHER: PaletteTheme = {
  id: "vanisher",
  label: "vanisher",
  look: "haze",
  hues: ["#4f8fa8", "#6fb0a6", "#8fa3b8", "#c2a878"],
  dark: {
    bg: "#04080a",
    fg: "#e3ecee",
    neutral: "#a9bcc2",
    neutralHover: "#cbd9dd",
    onNeutral: "#081013",
    selection: "#16272d",
    shade: "#000000",
  },
  light: {
    bg: "#eef4f5",
    fg: "#0f1c20",
    neutral: "#3a4f57",
    neutralHover: "#28393f",
    onNeutral: "#f5fafb",
    selection: "#d3e1e4",
    shade: "rgb(15 28 32 / 0.3)",
  },
};

// One green at three strengths, and a grey.
const BRAT: PaletteTheme = {
  id: "brat",
  label: "brat",
  look: "neon",
  hues: ["#8ace00", "#6f9a1c", "#c5dd7a", "#9a9f90"],
  dark: {
    bg: "#060804",
    fg: "#eef3e4",
    neutral: "#b9c4a6",
    neutralHover: "#d6dfc6",
    onNeutral: "#0d1207",
    selection: "#222b12",
    shade: "#000000",
  },
  light: {
    bg: "#f4f8ea",
    fg: "#141a08",
    neutral: "#44502c",
    neutralHover: "#303a1d",
    onNeutral: "#f9fcf1",
    selection: "#dce6c4",
    shade: "rgb(20 26 8 / 0.3)",
  },
};

// Greyscale; the orange is the one color.
const MDVLN: PaletteTheme = {
  id: "mdvln",
  label: "mdvln",
  look: "spot",
  hues: ["#e0762a", "#9c9a96", "#c4bcae", "#7f8791"],
  dark: {
    bg: "#070707",
    fg: "#ebebea",
    neutral: "#bdbcb9",
    neutralHover: "#dad9d6",
    onNeutral: "#0f0f0f",
    selection: "#262524",
    shade: "#000000",
  },
  light: {
    bg: "#f3f2f0",
    fg: "#161616",
    neutral: "#474644",
    neutralHover: "#323130",
    onNeutral: "#f9f8f7",
    selection: "#dedcd8",
    shade: "rgb(22 22 22 / 0.3)",
  },
};

// Embers in smoke: red, rose and amber over ash.
const PHOENIX: PaletteTheme = {
  id: "phoenix",
  label: "phoenix",
  look: "tint",
  hues: ["#c0564a", "#b87a8a", "#c98a4b", "#8f7f7a"],
  dark: {
    bg: "#090605",
    fg: "#efe6e1",
    neutral: "#c4b3aa",
    neutralHover: "#dfd1c9",
    onNeutral: "#130c0a",
    selection: "#2c1e1a",
    shade: "#000000",
  },
  light: {
    bg: "#f6f0ec",
    fg: "#1c1412",
    neutral: "#52423c",
    neutralHover: "#3b2e29",
    onNeutral: "#fbf7f4",
    selection: "#e6d9d1",
    shade: "rgb(28 20 18 / 0.3)",
  },
};

// Red flame and apricot against plum and indigo.
const VEGAS: PaletteTheme = {
  id: "vegas",
  label: "vegas",
  look: "neon",
  hues: ["#e8503a", "#e3955a", "#a07aac", "#6f7cc4"],
  dark: {
    bg: "#07050a",
    fg: "#ede7f2",
    neutral: "#bfb4cc",
    neutralHover: "#dad1e4",
    onNeutral: "#100b16",
    selection: "#261c33",
    shade: "#000000",
  },
  light: {
    bg: "#f5f1f8",
    fg: "#17111f",
    neutral: "#4b4159",
    neutralHover: "#352d40",
    onNeutral: "#faf7fc",
    selection: "#e2d9ec",
    shade: "rgb(23 17 31 / 0.3)",
  },
};

// Night navy with plum and moss; the mist is the one pale note.
const MOONLIGHT: PaletteTheme = {
  id: "moonlight",
  label: "moonlight",
  look: "ink",
  hues: ["#6a86c4", "#b07aa0", "#7fa08a", "#b8c5be"],
  dark: {
    bg: "#06070b",
    fg: "#e6e8ec",
    neutral: "#b4bfc0",
    neutralHover: "#d2dadb",
    onNeutral: "#0b0e12",
    selection: "#1b2230",
    shade: "#000000",
  },
  light: {
    bg: "#f1f3f4",
    fg: "#12161c",
    neutral: "#45505a",
    neutralHover: "#313a42",
    onNeutral: "#f7f9fa",
    selection: "#d8dee4",
    shade: "rgb(18 22 28 / 0.3)",
  },
};

// One faded teal at four strengths.
const BOARDS: PaletteTheme = {
  id: "boards",
  label: "boards",
  look: "haze",
  hues: ["#3fb0a5", "#8fd4d0", "#3f8f80", "#5f9ab0"],
  dark: {
    bg: "#040909",
    fg: "#e2f0ee",
    neutral: "#a8c8c4",
    neutralHover: "#c8dfdc",
    onNeutral: "#071110",
    selection: "#12302d",
    shade: "#000000",
  },
  light: {
    bg: "#eef6f5",
    fg: "#0e1c1b",
    neutral: "#3d5553",
    neutralHover: "#2b3f3d",
    onNeutral: "#f5fbfa",
    selection: "#cfe4e1",
    shade: "rgb(14 28 27 / 0.3)",
  },
};

// Crayon pastels: sky, peach, mustard and coral.
const GELATO: PaletteTheme = {
  id: "gelato",
  label: "gelato",
  look: "band",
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
    shade: "rgb(28 23 18 / 0.3)",
  },
};

// A painted park: leaf, sand and clay, with slate as the one cool note.
const LOUIE: PaletteTheme = {
  id: "louie",
  label: "louie",
  look: "band",
  hues: ["#8fae55", "#d0b494", "#9aa3c0", "#c08a6c"],
  dark: {
    bg: "#080806",
    fg: "#efeee8",
    neutral: "#c4c0ae",
    neutralHover: "#dcd9ca",
    onNeutral: "#11110c",
    selection: "#262619",
    shade: "#000000",
  },
  light: {
    bg: "#f5f4ee",
    fg: "#18180f",
    neutral: "#4d4b3c",
    neutralHover: "#37362a",
    onNeutral: "#faf9f4",
    selection: "#e2dfd0",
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
  --z3-accent: oklch(from var(--z3-pop) min(l, 0.52) min(c * 1.4, 0.22) h);
  --z3-vivid: oklch(from var(--z3-pop) clamp(0.5, l, 0.66) min(c * 1.8, 0.28) h);
  --primary: var(--z3-accent);
  --primary-foreground: ${ON("var(--z3-accent)")};
  --message-action: var(--z3-pop);
  --message-action-foreground: ${ON("var(--z3-pop)")};
  --message-action-hover: color-mix(in oklab, var(--z3-pop) 85%, var(--foreground));
  --ring: var(--z3-vivid);
  --terminal-cursor: var(--z3-vivid);
  --z3-hue-line: inset 0 1px 0 var(--z3-vivid);
  --z3-pane: color-mix(in oklab, var(--z3-pop) var(--z3-tint, 10%), var(--app-theme-canvas));
  --background: var(--z3-pane);
  --app-chrome-background: var(--z3-pane);
  --toolbar-background: var(--z3-pane);
  --message-surface: color-mix(in oklab, var(--z3-pop) 22%, var(--z3-pane));
  background-color: var(--z3-pane);`;

// Dark panes stay near-black: `--z3-tint` is how much of the color the ground takes.
const DARK_LOOKS: Record<DarkLook, (cell: string) => string> = {
  tint: (cell) => `${cell} { --z3-tint: 8%; }`,
  // The ground is the canvas; color lives in the lines and the message bubbles.
  ink: (cell) => `${cell} { --z3-tint: 0%; }`,
  // Only the focused pane shows its color; the others turn grey.
  spot: (cell) =>
    `${cell} { --z3-tint: 0%; } ${cell}:not([data-focused]) { --z3-pop: oklch(from var(--z3-raw) l 0 h); }`,
  haze: (cell) =>
    `${cell} { --z3-tint: 2%; --app-chrome-background: transparent; --toolbar-background: transparent; background-image: linear-gradient(to bottom, color-mix(in oklab, var(--z3-pop) 18%, transparent), transparent 50%); }`,
  // The title bar carries the color; the body stays near-black.
  band: (cell) =>
    `${cell} { --z3-tint: 3%; --app-chrome-background: color-mix(in oklab, var(--z3-pop) 20%, var(--app-theme-canvas)); --toolbar-background: var(--app-chrome-background); }`,
  neon: (cell) =>
    `${cell} { --z3-tint: 0%; --z3-accent: var(--z3-vivid); --message-action: var(--z3-vivid); --message-action-foreground: ${ON("var(--z3-vivid)")}; --z3-hue-line: inset 0 1px 0 var(--z3-vivid); }`,
};

/** The theme's CSS: its colors, each pane's colors (`data-z3-hue`, PaneHost.tsx) and its flat look. */
export function paletteCss(theme: PaletteTheme): string {
  const root = `html[data-theme-id="${theme.id}"]`;
  const cell = `${root}.dark [data-z3-cell][data-z3-hue]`;
  const focused = `${root} [data-z3-cell][data-z3-hue][data-focused]`;
  // Flat and crisp: shadows have no blur. Only the tab bar fades: a dark sidebar shade, black at its top.
  const shadows = ["2xs", "xs", "sm", "md", "lg", "xl", "2xl"].map(
    (size, index) => `--shadow-${size}: 0 ${Math.ceil((index + 1) / 2)}px 0 0 var(--z3-shade);`,
  );
  return [
    `${root} { --z3-shade: ${theme.light.shade}; ${shadows.join(" ")} }`,
    `${root}.dark { --z3-shade: ${theme.dark.shade}; }`,
    ...theme.hues.map((hue, slot) => `${root} [data-z3-hue="${slot}"] { --z3-raw: ${hue}; }`),
    `${root} [data-z3-cell][data-z3-hue] {${PANE_RULES} }`,
    // On black the accent and the vivid edge go light; unfocused lines keep the true color.
    `${cell} { --z3-accent: oklch(from var(--z3-pop) max(l, 0.74) min(c * 1.2, 0.25) h); --z3-vivid: oklch(from var(--z3-pop) clamp(0.74, l * 1.15, 0.88) min(c * 2, 0.3) h); --z3-hue-line: inset 0 1px 0 var(--z3-pop); }`,
    // In a split, inactive panes keep a quarter of their color, and in dark mode no ground tint.
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue]:not([data-focused]) { --z3-pop: oklch(from var(--z3-raw) l calc(c * 0.25) h); }`,
    `${root}.dark [data-z3-split] [data-z3-cell][data-z3-hue]:not([data-focused]) { --z3-tint: 0%; }`,
    DARK_LOOKS[theme.look](cell),
    // The focused pane's edge: a hairline of the vivid color; a frame in a split. After the looks,
    // which set the other lines at the same specificity.
    `${focused} { --z3-hue-line: inset 0 0.5px 0 var(--z3-vivid); }`,
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused] { --z3-hue-line: inset 0 0 0 0.5px var(--z3-vivid); }`,
    `${root} [class*="shadow-composer"] { --tw-shadow: 0 2px 0 0 var(--z3-shade); }`,
    `${root}.dark [data-z3-host] { background-color: oklch(from var(--sidebar) calc(l * 0.8) c h); background-image: linear-gradient(to bottom, black, transparent var(--z3-bar)); background-size: auto; }`,
  ].join(" ");
}
