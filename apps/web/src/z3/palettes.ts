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
type Look = "ink" | "ice" | "bands" | "rim" | "ember" | "paper" | "film" | "dream" | "flat";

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
  look: "ice",
  hues: ["#7f9ab0", "#5782bb", "#c74b43", "#af7940"],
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

// Red on white and green-black, with slate, a dusty pink and a silver grey around it.
const FIGURE8: PaletteTheme = {
  id: "figure8",
  label: "figure8",
  look: "bands",
  hues: ["#ca2422", "#576261", "#d3b0ab", "#9da1a1"],
  dark: {
    bg: "#070b0b",
    fg: "#eef2f2",
    neutral: "#b4bdbd",
    neutralHover: "#d3dada",
    onNeutral: "#0b1213",
    selection: "#1f2a2b",
    shade: "#000000",
  },
  light: {
    bg: "#f5f8f8",
    fg: "#0f1c1d",
    neutral: "#384847",
    neutralHover: "#273534",
    onNeutral: "#f8fbfb",
    selection: "#d9e1e1",
    shade: "rgb(15 28 29 / 0.3)",
  },
};

// Night navy at three strengths, silver among them, and one gold note.
const VANISHER: PaletteTheme = {
  id: "vanisher",
  label: "vanisher",
  look: "paper",
  cornerDots: true,
  hues: ["#4f6aa3", "#8fa0ba", "#6f86a8", "#d1b275"],
  dark: {
    bg: "#080d17",
    fg: "#e6ebf3",
    neutral: "#a7b4cc",
    neutralHover: "#c8d1e2",
    onNeutral: "#0a101c",
    selection: "#1c2a44",
    shade: "#000000",
  },
  light: {
    bg: "#eff2f8",
    fg: "#101828",
    neutral: "#38476a",
    neutralHover: "#27334f",
    onNeutral: "#f6f8fc",
    selection: "#d5ddec",
    shade: "rgb(16 24 40 / 0.3)",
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

// Greyscale; the orange is the one color. The greys lean cool: a pure one takes an olive tint.
const MDVLN: PaletteTheme = {
  id: "mdvln",
  label: "mdvln",
  look: "ink",
  hues: ["#e0762a", "#9c9a96", "#c4bcae", "#7f8791"],
  dark: {
    bg: "#070708",
    fg: "#ebebea",
    neutral: "#bcbcbf",
    neutralHover: "#d9d9dc",
    onNeutral: "#0f0f0f",
    selection: "#252527",
    shade: "#000000",
  },
  light: {
    bg: "#f2f2f3",
    fg: "#161616",
    neutral: "#454547",
    neutralHover: "#313133",
    onNeutral: "#f8f8f9",
    selection: "#dcdcdf",
    shade: "rgb(22 22 22 / 0.3)",
  },
};

// Embers in smoke: red, rose and amber over ash.
const PHOENIX: PaletteTheme = {
  id: "phoenix",
  label: "phoenix",
  look: "ember",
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

// Night navy with plum and moss; the mist is the one pale note.
const MOONLIGHT: PaletteTheme = {
  id: "moonlight",
  label: "moonlight",
  look: "rim",
  hues: ["#6a86c4", "#b07aa0", "#7fa08a", "#b8c5be"],
  dark: {
    bg: "#05070f",
    fg: "#e6e8ec",
    neutral: "#a3b0dc",
    neutralHover: "#c5cdee",
    onNeutral: "#0a0d1a",
    selection: "#1a2240",
    shade: "#000000",
  },
  light: {
    bg: "#eff2f9",
    fg: "#12161c",
    neutral: "#374780",
    neutralHover: "#28356a",
    onNeutral: "#f7f9fd",
    selection: "#d4dcf0",
    shade: "rgb(18 22 28 / 0.3)",
  },
};

// One faded teal at four strengths.
const BOARDS: PaletteTheme = {
  id: "boards",
  label: "boards",
  look: "film",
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
  readonly hues: PaletteTheme["hues"];
}

// The app's grain (index.css --surface-grain) at about three times the strength, on a finer tile.
const GRAIN = `url("data:image/svg+xml,%3Csvg viewBox='0 0 160 160' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.1'/%3E%3C/svg%3E")`;

// A split's focused title bar, in the looks that set `--z3-band`.
const band = (theme: string) =>
  `${theme} [data-z3-split] [data-z3-cell][data-focused] [data-chat-header] { background-color: var(--z3-band); }`;

const mix = (color: string, share: number) =>
  `color-mix(in oklab, ${color} ${share}%, transparent)`;

// Dark panes on the canvas itself; color lives in the message bubbles and the frame.
const inkGround = (dark: string) =>
  `${dark} { --z3-tint: 0%; --z3-well: color-mix(in oklab, color-mix(in oklab, var(--z3-pane), var(--foreground) 5%), var(--z3-pop) 6%); --code-background: var(--z3-well); }`;

// Dark panes carry a short wash of their color from the top, under a see-through title bar.
const hazeGround = (dark: string) =>
  `${dark} { --z3-tint: 3%; --app-chrome-background: transparent; --toolbar-background: transparent; --z3-wash: linear-gradient(to bottom, ${mix("var(--z3-pop)", 24)}, transparent 6rem); background-image: var(--z3-wash); }`;

// The pane's own ground shows through its light-mode layers (z3.css clears the dark ones).
const clearLayers = (light: string, dark: string) =>
  `${light} > [data-slot="sidebar-inset"], ${light} > [data-slot="sidebar-inset"] > .bg-background, ${light} [data-workspace-area], ${light} [data-chat-header], ${dark} [data-chat-header] { background-color: transparent; background-image: none; }`;

// The frame is a rounded panel on the pane's own edge, in place of the hairline that stands on
// the dividers (z3.css rounds it to 16px at a window corner).
const panelFrame = (root: string, radius: string) =>
  `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-frame-radius: ${radius}; inset: 0; box-shadow: var(--z3-hue-line); }`;

// The tab scroller clips at its box; this leaves an active tab's glow or ghost room to show.
const tabRoom = (root: string) =>
  `${root} [data-z3-tabs] > div:first-child { padding: 4px 8px; margin: -4px -8px; }`;

const ACTIVE_TAB = `[data-z3-tabs] [data-active-tab="true"]`;
const INK_TAB = `{ background-color: var(--foreground); --contrast-foreground: var(--background); --contrast-muted-foreground: color-mix(in oklab, var(--background) 80%, var(--foreground)); }`;

// Each look sets `--z3-tint` (how much color a tinted ground takes), and may set `--z3-frame` (the
// focused pane's frame) and `--z3-box-shadow` (the prompt box's shadow) on the pane.
const LOOKS: Record<Look, (scope: Scope) => string> = {
  // The ground is the canvas; color lives in the message bubbles and the focused title bar.
  ink: ({ root, dark }) =>
    `${inkGround(dark)} ${dark} { --z3-band: color-mix(in oklab, var(--z3-pop) 18%, var(--z3-pane)); } ${band(`${root}.dark`)}`,
  // Cold and sharp: black or pale ground, a pale hairline frame, and square corners on the prompt
  // box, its buttons and the tabs. No shadow and no glow; the active tab carries a rule.
  ice: ({ root, light, dark }) => {
    const box = `${root} [data-z3-cell]`;
    return [
      inkGround(dark),
      `${root} { --z3-composer-drop: 0px; }`,
      `${light} { --z3-ice: oklch(from var(--z3-vivid) 0.36 0.06 h); }`,
      `${dark} { --z3-ice: oklch(from var(--z3-vivid) 0.94 0.03 h); }`,
      `${root} [data-z3-cell][data-z3-hue] { --z3-frame: inset 0 0 0 1px var(--z3-ice); --z3-box-shadow: 0 0 0 0.5px var(--z3-ice); }`,
      `${box} [data-slot="composer-shell"]::before, ${box} [data-slot="composer-host"], ${box} [data-slot="composer-host"]::before, ${box} [data-chat-composer-main-surface], ${box} [data-chat-composer-surface] { border-radius: 3px; }`,
      `${box} [data-chat-composer-footer] button { border-radius: 1px; }`,
      `${root} [data-z3-tabs] :is([data-active-tab], [data-active-tab] button, [data-active-tab] ~ button, [data-z3-tabs] > button) { border-radius: 1px; }`,
      `${root} ${ACTIVE_TAB} { background-color: transparent; box-shadow: inset 0 -1.5px 0 0 var(--foreground); }`,
    ].join(" ");
  },
  // Painted bands: the focused pane's frame is one thick band of its color, a move hint is a
  // gap in that band, in the ground's color, the prompt box has an ink edge and no shadow,
  // and the active tab is ink.
  bands: ({ root, light, dark }) =>
    [
      inkGround(dark),
      `${light} { --z3-tint: 4%; }`,
      `${root} { --z3-composer-drop: 0px; }`,
      `${root} [data-z3-cell][data-z3-hue] { --z3-frame: inset 0 0 0 2px var(--z3-vivid); --z3-box-shadow: 0 0 0 1px var(--foreground); }`,
      panelFrame(root, "9px"),
      `${root} [data-z3-move-hint] { --z3-hint-depth: 2px; --z3-hint-length: 36px; --z3-hint-past: 0px; border-radius: 0; background-color: var(--app-theme-canvas); }`,
      `${root} ${ACTIVE_TAB} ${INK_TAB}`,
    ].join(" "),
  // Colored light at night: dark panes are deep, saturated tones of their color, not black. The
  // frame is bright on its top and left edges and faint on the others, and the prompt box throws
  // a soft light of the pane's color below it.
  rim: ({ root, light, dark }) =>
    [
      `${dark} { --z3-pane: oklch(from var(--z3-pop) 0.2 min(c * 0.75, 0.075) h); }`,
      `${root} { --z3-composer-drop: 0px; }`,
      `${root} [data-z3-cell][data-z3-hue] { --z3-frame: inset 1px 1px 0 0 var(--z3-vivid), inset -1px -1px 0 0 ${mix("var(--z3-vivid)", 30)}; }`,
      `${light} { --z3-box-shadow: 0 0 0 0.5px ${mix("var(--z3-vivid)", 40)}, 0 8px 22px -12px ${mix("var(--z3-vivid)", 70)}; }`,
      `${dark} { --z3-box-shadow: 0 0 0 0.5px ${mix("var(--z3-vivid)", 40)}, 0 8px 26px -10px ${mix("var(--z3-pop)", 70)}; }`,
    ].join(" "),
  // Embers on black: the frame is a hairline with a low glow of the pane's color along its
  // bottom edge, under the prompt box.
  ember: ({ root, light, dark }) =>
    [
      inkGround(dark),
      `${dark} { --z3-ember: ${mix("var(--z3-pop)", 85)}; }`,
      `${light} { --z3-tint: 10%; --z3-ember: ${mix("var(--z3-pop)", 60)}; }`,
      `${root} [data-z3-cell][data-z3-hue] { --z3-frame: inset 0 0 0 0.5px var(--z3-vivid), inset 0 -24px 22px -21px var(--z3-ember); }`,
    ].join(" "),
  // Quiet paper: the prompt box lies on the pane as a sheet, under a soft shadow.
  paper: ({ root, dark }) =>
    [
      hazeGround(dark),
      `${root} { --z3-composer-drop: 0px; }`,
      `${root} [data-z3-cell][data-z3-hue] { --z3-box-shadow: 0 0.5px 1px ${mix("var(--z3-ink)", 35)}, 0 8px 18px -10px ${mix("var(--z3-ink)", 45)}; }`,
      `${dark} { --z3-box-shadow: 0 0.5px 1px rgb(0 0 0 / 0.6), 0 10px 22px -8px rgb(0 0 0 / 0.8); }`,
    ].join(" "),
  // A faded print: film grain over the whole pane, and no shadow under the glass prompt box.
  film: ({ root, light, dark }) =>
    [
      hazeGround(dark),
      `${root} { --z3-composer-drop: 0px; }`,
      `${light} { --app-chrome-background: transparent; --toolbar-background: transparent; background-image: ${GRAIN}; background-size: 160px 160px; }`,
      `${dark} { background-image: ${GRAIN}, var(--z3-wash); background-size: 160px 160px, auto; }`,
      clearLayers(light, dark),
    ].join(" "),
  // Haze under film grain: one wide, faint glow of the pane's own color from the top, seen through
  // a transparent title bar, see-through message bubbles and the glass prompt box. The glow is a
  // small step in lightness, so text keeps its contrast.
  dream: ({ root, light, dark }) =>
    [
      `${root} { --z3-composer-drop: 0px; }`,
      `${light} { --z3-tint: 14%; --z3-glow: oklch(from var(--z3-pop) 0.9 min(c, 0.06) h); }`,
      `${dark} { --z3-tint: 10%; --z3-glow: oklch(from var(--z3-pop) 0.26 min(c, 0.05) h); }`,
      `${light}, ${dark} { --app-chrome-background: transparent; --toolbar-background: transparent; --message-surface: color-mix(in oklab, var(--z3-pop) 22%, color-mix(in oklab, var(--z3-pane) 70%, transparent)); background-image: ${GRAIN}, radial-gradient(140% 60% at 50% 0%, color-mix(in oklab, var(--z3-glow) 35%, transparent), transparent 80%); background-size: 160px 160px, auto; }`,
      clearLayers(light, dark),
      // Glass rims in place of the hairline dividers: a faint highlight on each pane's top and left
      // inner edges and a soft shade on its bottom and right, so a seam between panes reads as a ridge.
      `${root} [data-z3-cell]::before { background-image: none; }`,
      `${root} [data-z3-cell]::after { content: ""; position: absolute; inset: 0; z-index: 60; pointer-events: none; box-shadow: inset 1px 1px 0 var(--z3-rim-light), inset -1px -1px 0 var(--z3-rim-shade); }`,
      `${root} { --z3-rim-light: rgb(255 255 255 / 0.35); --z3-rim-shade: rgb(23 17 31 / 0.1); } ${root}.dark { --z3-rim-light: rgb(255 255 255 / 0.06); --z3-rim-shade: rgb(0 0 0 / 0.4); }`,
      // The focused pane's frame is a lit glass edge that glows: a highlight on its near edges, a
      // halo of its color on both sides of the edge, and a wide faint glow inside. No hard outline.
      `${light} { --z3-frame: inset 1px 1px 0 rgb(255 255 255 / 0.8), inset -1px -1px 0 ${mix("var(--z3-vivid)", 45)}, inset 0 0 12px ${mix("var(--z3-pop)", 55)}, inset 0 0 40px ${mix("var(--z3-raw)", 22)}, 0 0 14px ${mix("var(--z3-pop)", 60)}; }`,
      `${dark} { --z3-frame: inset 1px 1px 0 rgb(255 255 255 / 0.22), inset -1px -1px 0 ${mix("var(--z3-vivid)", 35)}, inset 0 0 12px ${mix("var(--z3-pop)", 50)}, inset 0 0 44px ${mix("var(--z3-raw)", 18)}, 0 0 16px ${mix("var(--z3-pop)", 55)}; --z3-well: color-mix(in oklab, var(--z3-pane), var(--foreground) 13%); --code-background: var(--z3-pane); }`,
      panelFrame(root, "10px"),
      `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::after { box-shadow: none; }`,
      // The halo's outer half falls on the neighbors, past the pane's own clip.
      `${root} [data-z3-split] [data-z3-cell][data-focused] { overflow-clip-margin: 16px; }`,
      // The prompt box and the active tab glow the same way: a thin lit edge in a soft halo.
      `${light} { --z3-box-shadow: 0 0 0 0.5px ${mix("var(--z3-vivid)", 30)}, 0 0 18px -4px ${mix("var(--z3-pop)", 50)}; }`,
      `${dark} { --z3-box-shadow: 0 0 0 0.5px ${mix("var(--z3-vivid)", 30)}, 0 0 20px -4px ${mix("var(--z3-pop)", 45)}; }`,
      `${root} { --z3-neon: oklch(from var(--primary) 0.66 0.15 h); } ${root}.dark { --z3-neon: var(--primary); }`,
      `${root} ${ACTIVE_TAB} { background-color: ${mix("var(--z3-neon)", 20)}; box-shadow: inset 0 0 0 0.5px ${mix("var(--z3-neon)", 60)}, inset 0 0 8px ${mix("var(--z3-neon)", 35)}, 0 0 10px ${mix("var(--z3-neon)", 60)}; }`,
      tabRoom(root),
      // Move hints are soft light strips on the edge, glowing in the neighbor's color.
      `${root} [data-z3-move-hint] { --z3-hint-depth: 3px; --z3-hint-length: 28px; --z3-hint-past: 0px; border-radius: 9999px; box-shadow: 0 0 10px 1px color-mix(in oklab, var(--z3-hint) 65%, transparent); }`,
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
      `${light} [data-user-message-bubble], ${dark} [data-user-message-bubble] { --context-chip-message-ink: var(--contrast-message-foreground); --info-foreground: var(--contrast-message-foreground); --z3-muted: color-mix(in oklab, var(--contrast-message-foreground) 80%, var(--message-surface)); --muted-foreground: var(--z3-muted); --contrast-muted-foreground: var(--z3-muted); --contrast-icon-muted: var(--z3-muted); }`,
      `${dark} [data-chat-composer-surface] { --context-chip-message-ink: var(--contrast-foreground); }`,
      // No fades: content meets the title bar at a hard edge (the variable also sets the gap above
      // the first message).
      `${light}, ${dark} { --workspace-titlebar-scroll-fade-height: 0px; --contrast-border: var(--border); }`,
      // The inverted title bar, and the buttons over it; an open right panel takes them off it.
      band(root),
      `${root} [data-z3-split] [data-z3-cell][data-focused] :is([data-chat-header], [data-workspace-titlebar-controls]:not(:has(> [aria-hidden="false"])), [data-z3-artifact]) { color: var(--z3-on-band); --z3-band-mark: currentcolor; --contrast-foreground: var(--z3-on-band); --contrast-toolbar-foreground: var(--z3-on-band); --contrast-muted-foreground: color-mix(in oklab, var(--z3-on-band) 80%, var(--z3-band)); --contrast-secondary-label: var(--contrast-muted-foreground); --contrast-icon-muted: var(--contrast-muted-foreground); }`,
      `${light} { --z3-pane: oklch(from var(--z3-pop) 0.89 min(c * 0.5, 0.06) h); --foreground: var(--z3-ink); --message-surface: var(--z3-ink); --contrast-message-foreground: var(--z3-paper); --z3-accent: oklch(from var(--z3-pop) 0.45 min(c * 1.3, 0.2) h); --z3-band: var(--z3-ink); --z3-on-band: var(--z3-paper); --z3-shade: var(--z3-ink); --z3-edge: var(--z3-ink); --border: color-mix(in oklab, var(--z3-ink) 22%, transparent); }`,
      `${dark} { --z3-pane: oklch(from var(--z3-pop) 0.3 min(c * 0.4, 0.045) h); --z3-paper: oklch(from var(--z3-pop) 0.4 min(c * 0.4, 0.045) h); --code-background: oklch(from var(--z3-pane) calc(l - 0.07) calc(c * 0.7) h); --z3-band: oklch(from var(--z3-pop) 0.8 min(c * 0.4, 0.08) h); --z3-on-band: var(--z3-ink); --message-surface: var(--z3-band); --contrast-message-foreground: var(--z3-ink); --z3-edge: black; --error-foreground: oklch(0.82 0.11 22); --destructive-foreground: var(--error-foreground); --border: color-mix(in oklab, black 45%, transparent); }`,
      `${root} { --z3-composer-drop: 3px; --z3-composer-drop-x: 3px; }`,
      `${light} [data-chat-composer-surface], ${dark} [data-chat-composer-surface] { background-color: var(--z3-paper); }`,
      `${root} :is(.dropdown-glass, .dialog-glass) { --glass-opacity: 100%; box-shadow: 3px 3px 0 0 var(--z3-shade); }`,
      `${root} .dropdown-glass, ${root}:not(.dark) .dialog-glass { border-color: var(--z3-shade); }`,
      `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-edge); }`,
      `${root} ${ACTIVE_TAB} ${INK_TAB}`,
    ].join(" "),
};

/** The theme's CSS: its colors, each pane's colors (`data-z3-hue`, PaneHost.tsx) and its flat look. */
export function paletteCss(theme: PaletteTheme): string {
  const root = `html[data-theme-id="${theme.id}"]`;
  const light = `${root}:not(.dark) [data-z3-cell][data-z3-hue]`;
  const dark = `${root}.dark [data-z3-cell][data-z3-hue]`;
  return [
    `${root} { --z3-shade: ${theme.light.shade}; --z3-composer-drop: 2px; }`,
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
    LOOKS[theme.look]({ root, light, dark, hues: theme.hues }),
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-hue-line: var(--z3-frame, inset 0 0 0 0.5px var(--z3-vivid)); }`,
    // The prompt box is a light sheet on the pane's color.
    `${light} [data-slot="composer-shell"] { --chat-composer-glass-surface: var(--z3-paper); }`,
    // The prompt box is the host, or its main surface under a banner; a banner casts no shadow.
    `${root} [data-slot="composer-host"]:not(:has([data-composer-banner-surface="attached"])), ${root} [data-chat-composer-main-surface] { --tw-shadow: var(--z3-box-shadow, var(--z3-composer-drop-x, 0px) var(--z3-composer-drop) 0 0 var(--z3-shade)); }`,
    // Tiny marks 3px in from each pane corner, clear of the title bar's buttons.
    theme.cornerDots
      ? `${root} [data-z3-cell]::after { content: ""; position: absolute; inset: 3px; z-index: 61; pointer-events: none; --z3-dot: radial-gradient(circle, var(--z3-dot-color) 0 0.75px, transparent 1.25px); background: var(--z3-dot) 0 0 / 3px 3px no-repeat, var(--z3-dot) 100% 0 / 3px 3px no-repeat, var(--z3-dot) 0 100% / 3px 3px no-repeat, var(--z3-dot) 100% 100% / 3px 3px no-repeat; } ${root} { --z3-dot-color: color-mix(in oklab, var(--foreground) 45%, transparent); } ${root}.dark { --z3-dot-color: rgb(255 255 255 / 0.85); }`
      : "",
    // Only the tab bar fades: a dark sidebar shade, black at its top (a flat theme has no fade).
    `${root}.dark [data-z3-host] { background-color: oklch(from var(--sidebar) calc(l * 0.8) c h); background-image: ${theme.look === "flat" ? "none" : "linear-gradient(to bottom, black, transparent var(--z3-bar))"}; background-size: auto; }`,
  ].join(" ");
}
