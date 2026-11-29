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

/** How a pane carries its color (`LOOKS`): flat panes in both modes, the others in dark mode only. */
type Look = "tint" | "ink" | "spot" | "haze" | "dream" | "flat";

export interface PaletteTheme {
  readonly id: string;
  readonly label: string;
  readonly look: Look;
  /** Tiny marks at each pane's corners. */
  readonly cornerDots?: true;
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
  cornerDots: true,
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
  look: "flat",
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
    shade: "#141a08",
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
  look: "dream",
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

// A painted park: leaf, sand and clay, with slate as the one cool note.
const LOUIE: PaletteTheme = {
  id: "louie",
  label: "louie",
  look: "flat",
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
    shade: "#18180f",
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
  --z3-ink: oklch(from var(--z3-raw) 0.27 min(c * 0.15, 0.015) h);
  --z3-paper: oklch(from var(--z3-raw) 0.985 min(c * 0.12, 0.012) h);
  --primary: var(--z3-accent);
  --primary-foreground: ${ON("var(--z3-accent)")};
  --z3-spark: oklch(from var(--z3-pop) 0.56 min(c * 1.15, 0.16) h);
  --message-action: var(--z3-spark);
  --message-action-foreground: ${ON("var(--z3-spark)")};
  --message-action-hover: color-mix(in oklab, var(--z3-spark) 85%, var(--foreground));
  --ring: var(--z3-vivid);
  --terminal-cursor: var(--z3-vivid);
  --z3-pane: color-mix(in oklab, var(--z3-pop) var(--z3-tint, 20%), var(--app-theme-canvas));
  --background: var(--z3-pane);
  --app-chrome-background: var(--z3-pane);
  --toolbar-background: var(--z3-pane);
  --message-surface: oklch(from color-mix(in oklab, var(--z3-pop) 22%, var(--z3-pane)) l min(c, 0.05) h);
  background-color: var(--z3-pane);`;

// Muted text a few steps under the pane's own text color, for grounds far from the canvas. The
// contrast colors are set as well: index.css computes them once, on the root.
const PANE_MUTED = `
  --z3-muted: color-mix(in oklab, var(--foreground) 78%, var(--z3-pane));
  --muted-foreground: var(--z3-muted);
  --contrast-muted-foreground: var(--z3-muted);
  --contrast-placeholder: var(--z3-muted);
  --contrast-secondary-label: var(--z3-muted);
  --contrast-icon-muted: var(--z3-muted);`;

interface Scope {
  readonly root: string;
  /** The theme's panes in light and in dark mode. */
  readonly light: string;
  readonly dark: string;
}

// The app's grain (index.css --surface-grain) at about three times the strength, on a finer tile.
const DREAM_GRAIN = `url("data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.1'/%3E%3C/svg%3E")`;

// Shadows have no blur and fall straight down; a flat theme's fall down and right.
const shadowTokens = (diagonal: boolean) =>
  ["2xs", "xs", "sm", "md", "lg", "xl", "2xl"]
    .map((size, index) => {
      const drop = Math.ceil((index + 1) / 2);
      return `--shadow-${size}: ${diagonal ? drop : 0}px ${drop}px 0 0 var(--z3-shade);`;
    })
    .join(" ");

// `--z3-tint` is how much color a tinted ground takes.
const LOOKS: Record<Look, (scope: Scope) => string> = {
  tint: ({ dark }) => `${dark} { --z3-tint: 12%; }`,
  // The ground is the canvas; color lives in the message bubbles and the focused title bar.
  ink: ({ dark }) => `${dark} { --z3-tint: 0%; }`,
  // Only the focused pane shows its full color; the others keep half.
  spot: ({ dark }) =>
    `${dark} { --z3-tint: 0%; } ${dark}:not([data-focused]) { --z3-pop: oklch(from var(--z3-raw) l calc(c * 0.5) h); }`,
  // Quiet: no drop under the glass prompt box.
  haze: ({ root, dark }) =>
    `${root} { --z3-composer-drop: 0px; } ${dark} { --z3-tint: 3%; --app-chrome-background: transparent; --toolbar-background: transparent; background-image: linear-gradient(to bottom, color-mix(in oklab, var(--z3-pop) 24%, transparent), transparent 6rem); }`,
  // Haze under film grain: one wide, faint glow of the pane's own color from the top, seen through
  // a transparent title bar, see-through message bubbles and the glass prompt box. The glow is a
  // small step in lightness, so text keeps its contrast.
  dream: ({ root, light, dark }) =>
    [
      `${root} { --z3-composer-drop: 0px; }`,
      `${light} { --z3-tint: 14%; --z3-glow: oklch(from var(--z3-pop) 0.9 min(c, 0.06) h); }`,
      `${dark} { --z3-tint: 10%; --z3-glow: oklch(from var(--z3-pop) 0.26 min(c, 0.05) h); }`,
      `${light}, ${dark} { --app-chrome-background: transparent; --toolbar-background: transparent; --message-surface: color-mix(in oklab, var(--z3-pop) 22%, color-mix(in oklab, var(--z3-pane) 70%, transparent)); background-image: ${DREAM_GRAIN}, radial-gradient(140% 60% at 50% 0%, color-mix(in oklab, var(--z3-glow) 35%, transparent), transparent 80%); background-size: 160px 160px, auto; }`,
      `${light} > [data-slot="sidebar-inset"], ${light} > [data-slot="sidebar-inset"] > .bg-background, ${light} [data-workspace-area], ${light} [data-chat-header], ${dark} [data-chat-header] { background-color: transparent; background-image: none; }`,
      // Glass rims in place of the hairline dividers: a faint highlight on each pane's top and left
      // inner edges and a soft shade on its bottom and right, so a seam between panes reads as a ridge.
      `${root} [data-z3-cell]::before { background: none; }`,
      `${root} [data-z3-cell]::after { content: ""; position: absolute; inset: 0; z-index: 60; pointer-events: none; box-shadow: inset 1px 1px 0 var(--z3-rim-light), inset -1px -1px 0 var(--z3-rim-shade); }`,
      `${root} { --z3-rim-light: rgb(255 255 255 / 0.35); --z3-rim-shade: rgb(23 17 31 / 0.1); } ${root}.dark { --z3-rim-light: rgb(255 255 255 / 0.06); --z3-rim-shade: rgb(0 0 0 / 0.4); }`,
      // The focused pane's frame is a lit glass edge: a brighter highlight, its color on the far
      // edges, and a faint inner glow. A lone pane needs no frame.
      `${light} { --z3-focus-top: 0 0 transparent; --z3-focus-ring: inset 1px 1px 0 rgb(255 255 255 / 0.6), inset -1px -1px 0 color-mix(in oklab, var(--z3-vivid) 50%, transparent), inset 0 0 14px color-mix(in oklab, var(--z3-vivid) 20%, transparent); }`,
      `${dark} { --z3-focus-top: 0 0 transparent; --z3-focus-ring: inset 1px 1px 0 rgb(255 255 255 / 0.14), inset -1px -1px 0 color-mix(in oklab, var(--z3-vivid) 45%, transparent), inset 0 0 16px color-mix(in oklab, var(--z3-vivid) 22%, transparent); }`,
      // The frame floats 3px in with round corners, a glass panel inside the pane.
      `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { inset: 3px; border-radius: 12px; }`,
      // Move hints are soft light strips glowing through the glass, 4px in from the edge.
      `${root} [data-z3-move-hint] { border-radius: 9999px; box-shadow: 0 0 10px 1px color-mix(in oklab, var(--z3-hint) 65%, transparent); }`,
      `${root} [data-z3-move-hint="left"], ${root} [data-z3-move-hint="right"] { width: 3px; height: 28px; }`,
      `${root} [data-z3-move-hint="up"], ${root} [data-z3-move-hint="down"] { width: 28px; height: 3px; }`,
      `${root} [data-z3-move-hint="left"] { translate: 4px -50%; } ${root} [data-z3-move-hint="right"] { translate: calc(-100% - 4px) -50%; } ${root} [data-z3-move-hint="up"] { translate: -50% 4px; } ${root} [data-z3-move-hint="down"] { translate: -50% calc(-100% - 4px); }`,
    ].join(" "),
  // Full-color grounds and sharp, opaque surfaces: the prompt box sits on paper (light) or a step
  // off the ground (dark) with an ink edge, popups are opaque, shadows are ink and fall down and
  // right. The focused title bar, user messages and the active tab are inverted.
  flat: ({ root, light, dark }) =>
    [
      `${light}, ${dark} {${PANE_MUTED} }`,
      // Chips and links in a user message take its text color. themePalette.ts sets the chip color
      // only for a theme whose own message colors are inverted; markdown file chips skip it.
      `${light}, ${dark} { --context-chip-message: var(--contrast-message-foreground); }`,
      `${light} [data-user-message-bubble], ${dark} [data-user-message-bubble] { --context-chip-message-ink: var(--contrast-message-foreground); --info-foreground: var(--contrast-message-foreground); }`,
      // No fades: content meets the title bar at a hard edge (the variable also sets the gap above
      // the first message), and the dark changed-files header is a flat fill.
      `${light}, ${dark} { --workspace-titlebar-scroll-fade-height: 0px; }`,
      `${dark} [data-changed-files-header] { background-image: none; }`,
      `${light} { --z3-pane: oklch(from var(--z3-pop) 0.89 min(c * 0.5, 0.06) h); --foreground: var(--z3-ink); --message-surface: var(--z3-ink); --contrast-message-foreground: var(--z3-paper); --z3-accent: oklch(from var(--z3-pop) 0.45 min(c * 1.3, 0.2) h); --z3-band: var(--z3-ink); --z3-on-band: var(--z3-paper); --z3-shade: var(--z3-ink); --z3-edge: var(--z3-ink); --border: color-mix(in oklab, var(--z3-ink) 22%, transparent); }`,
      `${dark} { --z3-pane: oklch(from var(--z3-pop) 0.3 min(c * 0.4, 0.045) h); --z3-paper: oklch(from var(--z3-pop) 0.4 min(c * 0.4, 0.045) h); --code-background: oklch(from var(--z3-pane) calc(l - 0.07) calc(c * 0.7) h); --z3-band: oklch(from var(--z3-pop) 0.8 min(c * 0.4, 0.08) h); --z3-on-band: var(--z3-ink); --message-surface: var(--z3-band); --contrast-message-foreground: var(--z3-ink); --z3-edge: black; --border: color-mix(in oklab, black 45%, transparent); }`,
      `${root} { --z3-composer-drop: 3px; --z3-composer-drop-x: 3px; ${shadowTokens(true)} }`,
      `${light} [data-chat-composer-surface], ${dark} [data-chat-composer-surface] { background-color: var(--z3-paper); }`,
      // Menus, selects and popovers write their own blurred shadow (components/ui).
      `${root} [class*="shadow-[0_16px_40px"] { --tw-shadow: 3px 3px 0 0 var(--z3-shade); }`,
      // ComposerSurface.tsx sets the outline on its own element.
      `${light} [class*="shadow-composer"], ${dark} [class*="shadow-composer"] { --chat-composer-outline: var(--z3-edge); }`,
      `${root} [class*="shadow-[0_16px_40px"] { border-color: var(--z3-shade); --glass-opacity: 100%; }`,
      `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: var(--foreground); --contrast-foreground: var(--background); --contrast-muted-foreground: color-mix(in oklab, var(--background) 80%, var(--foreground)); }`,
    ].join(" "),
};

/** The theme's CSS: its colors, each pane's colors (`data-z3-hue`, PaneHost.tsx) and its flat look. */
export function paletteCss(theme: PaletteTheme): string {
  const root = `html[data-theme-id="${theme.id}"]`;
  const light = `${root}:not(.dark) [data-z3-cell][data-z3-hue]`;
  const dark = `${root}.dark [data-z3-cell][data-z3-hue]`;
  const focused = `${root} [data-z3-cell][data-z3-hue][data-focused]`;
  return [
    `${root} { --z3-shade: ${theme.light.shade}; --z3-composer-drop: 2px; ${shadowTokens(false)} }`,
    `${root}.dark { --z3-shade: ${theme.dark.shade}; }`,
    ...theme.hues.map((hue, slot) => `${root} [data-z3-hue="${slot}"] { --z3-raw: ${hue}; }`),
    `${root} [data-z3-cell][data-z3-hue] {${PANE_RULES} }`,
    // Code and cards sit a shade off the pane's own ground, so they take its color: lighter in light
    // mode (syntax colors hold 4.5:1), a step up in dark mode.
    `${light} { --z3-well: color-mix(in oklab, var(--z3-pane), var(--z3-paper) 45%); --code-background: var(--z3-well); }`,
    `${dark} { --z3-well: color-mix(in oklab, var(--z3-pane), var(--foreground) 7%); --contrast-input: color-mix(in oklab, var(--z3-pane), var(--foreground) 35%); }`,
    `${root} [data-z3-cell][data-z3-hue] { --secondary: var(--z3-well); --card: var(--z3-well); --muted: var(--z3-well); --accent: color-mix(in oklab, var(--z3-pane), var(--foreground) 8%); }`,
    // The diff surface resets its code color to the pane's ground; it takes the pane's code shade.
    `${root} [data-z3-cell] .diff-render-surface { --code-background: inherit; }`,
    // On black the accent and the vivid edge go light.
    `${dark} { --z3-accent: oklch(from var(--z3-pop) max(l, 0.74) min(c * 1.2, 0.25) h); --z3-vivid: oklch(from var(--z3-pop) clamp(0.74, l * 1.15, 0.88) min(c * 2, 0.3) h); --z3-spark: oklch(from var(--z3-pop) 0.72 min(c * 1.15, 0.16) h); }`,
    // In a split, inactive panes keep about half their color.
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue]:not([data-focused]) { --z3-pop: oklch(from var(--z3-raw) l calc(c * 0.55) h); }`,
    LOOKS[theme.look]({ root, light, dark }),
    // The focused pane's edge: a hairline of the vivid color; a frame in a split.
    `${focused} { --z3-hue-line: var(--z3-focus-top, inset 0 0.5px 0 var(--z3-vivid)); }`,
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused] { --z3-hue-line: var(--z3-focus-ring, inset 0 0 0 0.5px var(--z3-vivid)); }`,
    `${root} [class*="shadow-composer"] { --tw-shadow: var(--z3-composer-drop-x, 0px) var(--z3-composer-drop) 0 0 var(--z3-shade); }`,
    // Tiny marks 3px in from each pane corner, clear of the title bar's buttons.
    theme.cornerDots
      ? `${root} [data-z3-cell]::after { content: ""; position: absolute; inset: 3px; z-index: 61; pointer-events: none; --z3-dot: radial-gradient(circle, var(--z3-dot-color) 0 0.75px, transparent 1.25px); background: var(--z3-dot) 0 0 / 3px 3px no-repeat, var(--z3-dot) 100% 0 / 3px 3px no-repeat, var(--z3-dot) 0 100% / 3px 3px no-repeat, var(--z3-dot) 100% 100% / 3px 3px no-repeat; } ${root} { --z3-dot-color: color-mix(in oklab, var(--foreground) 45%, transparent); } ${root}.dark { --z3-dot-color: rgb(255 255 255 / 0.85); }`
      : "",
    // Only the tab bar fades: a dark sidebar shade, black at its top (a flat theme has no fade).
    `${root}.dark [data-z3-host] { background-color: oklch(from var(--sidebar) calc(l * 0.8) c h); background-image: ${theme.look === "flat" ? "none" : "linear-gradient(to bottom, black, transparent var(--z3-bar))"}; background-size: auto; }`,
  ].join(" ");
}
