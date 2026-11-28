interface PaletteVariant {
  readonly bg: string;
  readonly fg: string;
  /** The neutral: it tints the sidebar and every fixed surface. */
  readonly neutral: string;
  readonly neutralHover: string;
  readonly onNeutral: string;
  readonly selection: string;
  /** One per pane slot: `HUES` in layout.ts. */
  readonly hues: readonly [string, string, string, string];
  /** The color of the hard, unblurred shadows. */
  readonly shade: string;
}

/** How a dark pane carries its color (`DARK_LOOKS`); light panes always tint. */
type DarkLook = "tint" | "ink" | "spot" | "haze" | "band" | "neon";

export interface PaletteTheme {
  readonly id: string;
  readonly label: string;
  readonly look: DarkLook;
  readonly light: PaletteVariant;
  readonly dark: PaletteVariant;
}

// One lightness band; the cold pair and the ochre stay muted, so the red is the one loud note.
const KIDA: PaletteTheme = {
  id: "kida",
  label: "kida",
  look: "ink",
  dark: {
    bg: "#05070a",
    fg: "#e4ebf1",
    neutral: "#b4c1cf",
    neutralHover: "#d3dce5",
    onNeutral: "#0a0f16",
    selection: "#1c2733",
    hues: ["#7ca6b4", "#5782bb", "#c74b43", "#af7940"],
    shade: "#000000",
  },
  light: {
    bg: "#f2f5f7",
    fg: "#111a23",
    neutral: "#3d4c5c",
    neutralHover: "#2a3642",
    onNeutral: "#f6f9fb",
    selection: "#d5dee6",
    hues: ["#306273", "#28528e", "#9a2925", "#7d4f1a"],
    shade: "rgb(17 26 35 / 0.3)",
  },
};

// Red on bone and soot: the red pair is the only color.
const FIGURE8: PaletteTheme = {
  id: "figure8",
  label: "figure8",
  look: "spot",
  dark: {
    bg: "#0a0707",
    fg: "#efe9e4",
    neutral: "#c9c0b8",
    neutralHover: "#e2dbd4",
    onNeutral: "#120d0c",
    selection: "#2b201e",
    hues: ["#d1483d", "#a8594d", "#bdb3a8", "#8f8a86"],
    shade: "#000000",
  },
  light: {
    bg: "#f5f1ec",
    fg: "#1a1413",
    neutral: "#4a4340",
    neutralHover: "#342e2c",
    onNeutral: "#faf7f3",
    selection: "#e4dbd3",
    hues: ["#a82a22", "#7d3a31", "#6b6259", "#4f4b48"],
    shade: "rgb(26 20 19 / 0.3)",
  },
};

// Open water: two sea tones, a haze blue, and sand as the one warm note.
const VANISHER: PaletteTheme = {
  id: "vanisher",
  label: "vanisher",
  look: "haze",
  dark: {
    bg: "#04080a",
    fg: "#e3ecee",
    neutral: "#a9bcc2",
    neutralHover: "#cbd9dd",
    onNeutral: "#081013",
    selection: "#16272d",
    hues: ["#4f8fa8", "#6fb0a6", "#8fa3b8", "#c2a878"],
    shade: "#000000",
  },
  light: {
    bg: "#eef4f5",
    fg: "#0f1c20",
    neutral: "#3a4f57",
    neutralHover: "#28393f",
    onNeutral: "#f5fafb",
    selection: "#d3e1e4",
    hues: ["#1f5f78", "#2a6e64", "#465c75", "#7a6230"],
    shade: "rgb(15 28 32 / 0.3)",
  },
};

// One green at three strengths, and a grey.
const BRAT: PaletteTheme = {
  id: "brat",
  label: "brat",
  look: "neon",
  dark: {
    bg: "#060804",
    fg: "#eef3e4",
    neutral: "#b9c4a6",
    neutralHover: "#d6dfc6",
    onNeutral: "#0d1207",
    selection: "#222b12",
    hues: ["#8ace00", "#6f9a1c", "#c5dd7a", "#9a9f90"],
    shade: "#000000",
  },
  light: {
    bg: "#f4f8ea",
    fg: "#141a08",
    neutral: "#44502c",
    neutralHover: "#303a1d",
    onNeutral: "#f9fcf1",
    selection: "#dce6c4",
    hues: ["#4f7a00", "#3f5f0f", "#6b7a2a", "#565b4b"],
    shade: "rgb(20 26 8 / 0.3)",
  },
};

// Greyscale; the orange is the one color.
const MDVLN: PaletteTheme = {
  id: "mdvln",
  label: "mdvln",
  look: "spot",
  dark: {
    bg: "#070707",
    fg: "#ebebea",
    neutral: "#bdbcb9",
    neutralHover: "#dad9d6",
    onNeutral: "#0f0f0f",
    selection: "#262524",
    hues: ["#e0762a", "#9c9a96", "#c4bcae", "#7f8791"],
    shade: "#000000",
  },
  light: {
    bg: "#f3f2f0",
    fg: "#161616",
    neutral: "#474644",
    neutralHover: "#323130",
    onNeutral: "#f9f8f7",
    selection: "#dedcd8",
    hues: ["#b0500f", "#5c5a57", "#6e6657", "#4b535d"],
    shade: "rgb(22 22 22 / 0.3)",
  },
};

// Embers in smoke: red, rose and amber over ash.
const PHOENIX: PaletteTheme = {
  id: "phoenix",
  label: "phoenix",
  look: "tint",
  dark: {
    bg: "#090605",
    fg: "#efe6e1",
    neutral: "#c4b3aa",
    neutralHover: "#dfd1c9",
    onNeutral: "#130c0a",
    selection: "#2c1e1a",
    hues: ["#c0564a", "#b87a8a", "#c98a4b", "#8f7f7a"],
    shade: "#000000",
  },
  light: {
    bg: "#f6f0ec",
    fg: "#1c1412",
    neutral: "#52423c",
    neutralHover: "#3b2e29",
    onNeutral: "#fbf7f4",
    selection: "#e6d9d1",
    hues: ["#96332a", "#7f4557", "#8a5519", "#5c4f4a"],
    shade: "rgb(28 20 18 / 0.3)",
  },
};

// Red flame and apricot against plum and indigo.
const VEGAS: PaletteTheme = {
  id: "vegas",
  label: "vegas",
  look: "neon",
  dark: {
    bg: "#07050a",
    fg: "#ede7f2",
    neutral: "#bfb4cc",
    neutralHover: "#dad1e4",
    onNeutral: "#100b16",
    selection: "#261c33",
    hues: ["#e8503a", "#e3955a", "#a07aac", "#6f7cc4"],
    shade: "#000000",
  },
  light: {
    bg: "#f5f1f8",
    fg: "#17111f",
    neutral: "#4b4159",
    neutralHover: "#352d40",
    onNeutral: "#faf7fc",
    selection: "#e2d9ec",
    hues: ["#b02a18", "#8f4a14", "#6a3f78", "#3d4a96"],
    shade: "rgb(23 17 31 / 0.3)",
  },
};

// Night navy with plum and moss; the mist is the one pale note.
const MOONLIGHT: PaletteTheme = {
  id: "moonlight",
  label: "moonlight",
  look: "ink",
  dark: {
    bg: "#06070b",
    fg: "#e6e8ec",
    neutral: "#b4bfc0",
    neutralHover: "#d2dadb",
    onNeutral: "#0b0e12",
    selection: "#1b2230",
    hues: ["#6a86c4", "#b07aa0", "#7fa08a", "#b8c5be"],
    shade: "#000000",
  },
  light: {
    bg: "#f1f3f4",
    fg: "#12161c",
    neutral: "#45505a",
    neutralHover: "#313a42",
    onNeutral: "#f7f9fa",
    selection: "#d8dee4",
    hues: ["#2d4a85", "#7a3d66", "#3f6149", "#556660"],
    shade: "rgb(18 22 28 / 0.3)",
  },
};

// One faded teal at four strengths.
const BOARDS: PaletteTheme = {
  id: "boards",
  label: "boards",
  look: "haze",
  dark: {
    bg: "#040909",
    fg: "#e2f0ee",
    neutral: "#a8c8c4",
    neutralHover: "#c8dfdc",
    onNeutral: "#071110",
    selection: "#12302d",
    hues: ["#3fb0a5", "#8fd4d0", "#3f8f80", "#5f9ab0"],
    shade: "#000000",
  },
  light: {
    bg: "#eef6f5",
    fg: "#0e1c1b",
    neutral: "#3d5553",
    neutralHover: "#2b3f3d",
    onNeutral: "#f5fbfa",
    selection: "#cfe4e1",
    hues: ["#18705f", "#2a6f8a", "#1f5a55", "#4a6f70"],
    shade: "rgb(14 28 27 / 0.3)",
  },
};

// Crayon pastels: sky, peach, mustard and coral.
const GELATO: PaletteTheme = {
  id: "gelato",
  label: "gelato",
  look: "band",
  dark: {
    bg: "#090807",
    fg: "#f2ede8",
    neutral: "#d2c3b6",
    neutralHover: "#e6dbd1",
    onNeutral: "#14100d",
    selection: "#2e2620",
    hues: ["#6cbff0", "#e2b498", "#d9b357", "#d0685c"],
    shade: "#000000",
  },
  light: {
    bg: "#f7f3ee",
    fg: "#1c1712",
    neutral: "#544a42",
    neutralHover: "#3d352f",
    onNeutral: "#fbf8f4",
    selection: "#e8ddd2",
    hues: ["#1f6a9a", "#8a4f2e", "#7a5d10", "#a03a30"],
    shade: "rgb(28 23 18 / 0.3)",
  },
};

// A painted park: leaf, sand and clay, with slate as the one cool note.
const LOUIE: PaletteTheme = {
  id: "louie",
  label: "louie",
  look: "band",
  dark: {
    bg: "#080806",
    fg: "#efeee8",
    neutral: "#c4c0ae",
    neutralHover: "#dcd9ca",
    onNeutral: "#11110c",
    selection: "#262619",
    hues: ["#8fae55", "#d0b494", "#9aa3c0", "#c08a6c"],
    shade: "#000000",
  },
  light: {
    bg: "#f5f4ee",
    fg: "#18180f",
    neutral: "#4d4b3c",
    neutralHover: "#37362a",
    onNeutral: "#faf9f4",
    selection: "#e2dfd0",
    hues: ["#4a6a18", "#7a5a32", "#46507a", "#8a4e30"],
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

export function paletteOf(themeId: string, mode: "light" | "dark"): ReadonlyArray<string> | null {
  return PALETTE_THEMES.find((theme) => theme.id === themeId)?.[mode].hues ?? null;
}

// A pane's own accent and flat ground. Scoped to the theme: a `var()` of a missing hue would
// blank these variables in every other theme.
const PANE_RULES = `
  --z3-hue: var(--z3-raw);
  --primary: var(--z3-hue);
  --z3-on-hue: oklch(from var(--z3-hue) clamp(0, (0.6 - l) * 999, 1) 0 0);
  --primary-foreground: var(--z3-on-hue);
  --message-action: var(--z3-hue);
  --message-action-foreground: var(--z3-on-hue);
  --message-action-hover: color-mix(in oklab, var(--z3-hue) 85%, var(--foreground));
  --ring: var(--z3-hue);
  --terminal-cursor: var(--z3-hue);
  --z3-hue-line: inset 0 1px 0 var(--z3-hue);
  --z3-pane: color-mix(in oklab, var(--z3-hue) var(--z3-tint, 15%), var(--app-theme-canvas));
  --background: var(--z3-pane);
  --app-chrome-background: var(--z3-pane);
  --toolbar-background: var(--z3-pane);
  --message-surface: color-mix(in oklab, var(--z3-hue) 16%, var(--z3-pane));
  background-color: var(--z3-pane);`;

// Dark panes stay near-black: `--z3-tint` is how much of the hue the ground takes.
const DARK_LOOKS: Record<DarkLook, (cell: string) => string> = {
  tint: (cell) => `${cell} { --z3-tint: 8%; }`,
  // The ground is the canvas; color lives in the lines and the message bubbles.
  ink: (cell) => `${cell} { --z3-tint: 0%; }`,
  // Only the focused pane shows its color; the others turn grey.
  spot: (cell) =>
    `${cell} { --z3-tint: 0%; } ${cell}:not([data-focused]) { --z3-hue: oklch(from var(--z3-raw) l 0 h); }`,
  haze: (cell) =>
    `${cell} { --z3-tint: 2%; --app-chrome-background: transparent; --toolbar-background: transparent; background-image: linear-gradient(to bottom, color-mix(in oklab, var(--z3-hue) 16%, transparent), transparent 50%); }`,
  // The title bar carries the color; the body stays near-black.
  band: (cell) =>
    `${cell} { --z3-tint: 3%; --app-chrome-background: color-mix(in oklab, var(--z3-hue) 24%, var(--app-theme-canvas)); --toolbar-background: var(--app-chrome-background); }`,
  neon: (cell) =>
    `${cell} { --z3-tint: 0%; --primary: var(--z3-vivid); --ring: var(--z3-vivid); --message-action: var(--z3-vivid); --terminal-cursor: var(--z3-vivid); --z3-on-hue: oklch(from var(--z3-vivid) clamp(0, (0.6 - l) * 999, 1) 0 0); --z3-hue-line: inset 0 1px 0 var(--z3-vivid); }`,
};

/** The theme's CSS: its hues, each pane's colors (`data-z3-hue`, PaneHost.tsx) and its flat look. */
export function paletteCss(theme: PaletteTheme): string {
  const vars = (variant: PaletteVariant) =>
    [
      ...variant.hues.map((hue, slot) => `--z3-hue-${slot}: ${hue};`),
      `--z3-shade: ${variant.shade};`,
    ].join(" ");
  const root = `html[data-theme-id="${theme.id}"]`;
  const cell = `${root}.dark [data-z3-cell][data-z3-hue]`;
  // Flat and crisp: shadows have no blur. Only the tab bar fades: a dark sidebar shade, black at its top.
  const shadows = ["2xs", "xs", "sm", "md", "lg", "xl", "2xl"].map(
    (size, index) => `--shadow-${size}: 0 ${Math.ceil((index + 1) / 2)}px 0 0 var(--z3-shade);`,
  );
  return [
    `${root} { ${vars(theme.light)} ${shadows.join(" ")} }`,
    `${root}.dark { ${vars(theme.dark)} }`,
    ...theme.dark.hues.map(
      (_, slot) => `${root} [data-z3-hue="${slot}"] { --z3-raw: var(--z3-hue-${slot}); }`,
    ),
    `${root} [data-z3-cell][data-z3-hue] {${PANE_RULES} }`,
    // The focused pane's edge: a hairline of a brighter, more saturated hue; a frame in a split.
    `${cell} { --z3-vivid: oklch(from var(--z3-hue) clamp(0.74, l * 1.2, 0.88) min(c * 2.2, 0.3) h); }`,
    `${cell}[data-focused] { --z3-hue-line: inset 0 0.5px 0 var(--z3-vivid); }`,
    `${root}.dark [data-z3-split] [data-z3-cell][data-z3-hue][data-focused] { --z3-hue-line: inset 0 0 0 0.5px var(--z3-vivid); }`,
    DARK_LOOKS[theme.look](cell),
    `${root} [class*="shadow-composer"] { --tw-shadow: 0 2px 0 0 var(--z3-shade); }`,
    `${root}.dark [data-z3-host] { background-color: oklch(from var(--sidebar) calc(l * 0.8) c h); background-image: linear-gradient(to bottom, black, transparent var(--z3-bar)); background-size: auto; }`,
  ].join(" ");
}
