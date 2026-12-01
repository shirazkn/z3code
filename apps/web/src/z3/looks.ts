import { texture } from "./textures";

/** How a palette theme draws its panes. */
export type Look =
  | "burn"
  | "clipping"
  | "dotted"
  | "dream"
  | "faded"
  | "flat"
  | "glitch"
  | "gouache"
  | "mural"
  | "poster"
  | "print";

export interface Scope {
  readonly root: string;
  /** The theme's panes in light and in dark mode. */
  readonly light: string;
  readonly dark: string;
}

interface Noise {
  readonly width: number;
  readonly height?: number;
  readonly frequency: number;
  /** Channels from 0 to 1. */
  readonly rgb: readonly [number, number, number];
  /** Opacity is `gain * noise - floor`, noise about 0.5: a steep gain makes specks. */
  readonly gain: number;
  readonly floor: number;
  readonly opacity?: number;
}

const noise = (
  name: string,
  { width, height = width, frequency, rgb: [r, g, b], gain, floor, opacity = 1 }: Noise,
) =>
  texture(
    name,
    width,
    height,
    `<filter id='n' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='${frequency}' numOctaves='3' seed='7' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} ${gain} 0 0 0 ${-floor}'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='${opacity}'/>`,
  );

/** A tile of one color that breaks up into grit from its bottom edge to its top. */
const grit = (name: string, height: number, [r, g, b]: Noise["rgb"], peak: number) =>
  texture(
    name,
    256,
    height,
    `<linearGradient id='f' x2='0' y2='1'><stop stop-opacity='0'/><stop offset='1' stop-opacity='${peak}'/></linearGradient><filter id='n' x='0' y='0' width='100%' height='100%' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='.7' numOctaves='3' seed='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0' result='n'/><feComposite in='SourceAlpha' in2='n' operator='arithmetic' k2='1' k3='1' k4='-1'/><feColorMatrix values='0 0 0 0 ${r} 0 0 0 0 ${g} 0 0 0 0 ${b} 0 0 0 5 0'/></filter><rect width='100%' height='100%' fill='url(#f)' filter='url(#n)'/>`,
  );

const FILM = noise("film", { width: 160, frequency: 0.9, rgb: [0, 0, 0], gain: 1, floor: 0.4 });

/** A pane whose ground shows through its title bar and chat area. */
const seeThrough = ({ light, dark }: Scope) =>
  `${light}, ${dark} { --app-chrome-background: transparent; --toolbar-background: transparent; } ${light} > [data-slot="sidebar-inset"], ${light} > [data-slot="sidebar-inset"] > .bg-background, ${light} [data-workspace-area], ${light} [data-chat-header], ${dark} [data-chat-header] { background-color: transparent; background-image: none; }`;

// A split's focused title bar, in the looks that set `--z3-band`.
const band = (theme: string) =>
  `${theme} [data-z3-split] [data-z3-cell][data-focused] [data-chat-header] { background-color: var(--z3-band); }`;

/** The focused pane's frame in a split. */
const frame = (root: string, line: string) =>
  `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-hue-line: ${line}; }`;

/** Text on the focused title bar, and the buttons over it; an open right panel takes them off it. */
const onBand = (theme: string) =>
  `${theme} [data-z3-split] [data-z3-cell][data-focused] :is([data-chat-header], [data-workspace-titlebar-controls]:not(:has(> [aria-hidden="false"])), [data-z3-artifact]) { color: var(--z3-on-band); --z3-band-mark: currentcolor; --contrast-foreground: var(--z3-on-band); --contrast-toolbar-foreground: var(--z3-on-band); --contrast-muted-foreground: color-mix(in oklab, var(--z3-on-band) 80%, var(--z3-band)); --contrast-secondary-label: var(--contrast-muted-foreground); --contrast-icon-muted: var(--contrast-muted-foreground); }`;

// Muted text a few steps under the pane's own text color, for grounds far from the canvas. The
// contrast colors are set as well: index.css computes them once, on the root.
const MUTED = `--z3-muted: color-mix(in oklab, var(--foreground) 78%, var(--z3-pane)); --muted-foreground: var(--z3-muted); --contrast-muted-foreground: var(--z3-muted); --contrast-placeholder: var(--z3-muted); --contrast-secondary-label: var(--z3-muted); --contrast-icon-muted: var(--z3-muted);`;

/**
 * Chips and links in a user message take its text color. themePalette.ts sets the chip color only
 * for a theme whose own message colors are inverted; markdown file chips skip it.
 */
const ownMessageInk = ({ light, dark }: Scope) =>
  `${light}, ${dark} { --context-chip-message: var(--contrast-message-foreground); } ${light} [data-user-message-bubble], ${dark} [data-user-message-bubble] { --context-chip-message-ink: var(--contrast-message-foreground); --info-foreground: var(--contrast-message-foreground); --contrast-muted-foreground: color-mix(in oklab, var(--contrast-message-foreground) 93%, var(--message-surface)); } ${dark} [data-chat-composer-surface] { --context-chip-message-ink: var(--contrast-foreground); }`;

// Full-color grounds and sharp, opaque surfaces: the prompt box sits on paper (light) or a step off
// the ground (dark) with an ink edge, popups are opaque, shadows are ink and fall down and right.
// The focused title bar, user messages and the active tab are inverted.
const flat = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    `${light}, ${dark} { ${MUTED} }`,
    ownMessageInk(scope),
    // No fades: content meets the title bar at a hard edge (the variable also sets the gap above
    // the first message).
    `${light}, ${dark} { --workspace-titlebar-scroll-fade-height: 0px; --contrast-border: var(--border); }`,
    band(root),
    onBand(root),
    `${light} { --z3-pane: oklch(from var(--z3-pop) 0.89 min(c * 0.5, 0.06) h); --foreground: var(--z3-ink); --message-surface: var(--z3-ink); --contrast-message-foreground: var(--z3-paper); --z3-accent: oklch(from var(--z3-pop) 0.45 min(c * 1.3, 0.2) h); --z3-band: var(--z3-ink); --z3-on-band: var(--z3-paper); --z3-shade: var(--z3-ink); --z3-edge: var(--z3-ink); --border: color-mix(in oklab, var(--z3-ink) 22%, transparent); }`,
    `${dark} { --z3-pane: oklch(from var(--z3-pop) 0.3 min(c * 0.4, 0.045) h); --z3-paper: oklch(from var(--z3-pop) 0.4 min(c * 0.4, 0.045) h); --code-background: oklch(from var(--z3-pane) calc(l - 0.07) calc(c * 0.7) h); --z3-band: oklch(from var(--z3-pop) 0.8 min(c * 0.4, 0.08) h); --z3-on-band: var(--z3-ink); --message-surface: var(--z3-band); --contrast-message-foreground: var(--z3-ink); --z3-edge: black; --error-foreground: oklch(0.82 0.11 22); --destructive-foreground: var(--error-foreground); --border: color-mix(in oklab, black 45%, transparent); }`,
    `${root} { --z3-composer-drop: 3px; --z3-composer-drop-x: 3px; }`,
    `${light} [data-chat-composer-surface], ${dark} [data-chat-composer-surface] { background-color: var(--z3-paper); }`,
    `${root} :is(.dropdown-glass, .dialog-glass) { --glass-opacity: 100%; box-shadow: 3px 3px 0 0 var(--z3-shade); }`,
    `${root} .dropdown-glass, ${root}:not(.dark) .dialog-glass { border-color: var(--z3-shade); }`,
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-edge); }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: var(--foreground); --contrast-foreground: var(--background); --contrast-muted-foreground: color-mix(in oklab, var(--background) 80%, var(--foreground)); }`,
  ].join(" ");
};

// Deep red that chars to black under grit at its foot, with red-hot marks: the focused title and its
// line of sparks, the frame's glow, messages. Light mode prints the same marks on warm paper.
const HORIZON = noise("horizon", {
  width: 240,
  height: 5,
  frequency: 0.6,
  rgb: [1, 0.74, 0.5],
  gain: 8,
  floor: 4.6,
  opacity: 0.8,
});
const burn = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light}, ${dark} { ${MUTED} --z3-hot: oklch(from var(--z3-raw) clamp(0.56, l + 0.1, 0.68) 0.21 min(h, 42)); --z3-spark: var(--z3-hot); --z3-band: oklch(from var(--z3-raw) clamp(0.42, l, 0.46) 0.18 min(h, 38)); --z3-on-band: #fff8ee; --contrast-message-foreground: #fff6ec; --message-surface: var(--z3-band); }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.245 0.1 h); --code-background: oklch(0.12 0.02 28); --z3-well: oklch(0.15 0.035 28); --z3-accent: oklch(from var(--z3-raw) 0.8 0.11 h); --z3-glow: inset 0 0 24px color-mix(in oklab, var(--z3-hot) 34%, transparent); --border: oklch(from var(--z3-raw) 0.5 0.16 h / 0.4); background-image: ${grit("char-dark", 480, [0.03, 0.004, 0], 1.1)}, ${noise("ash-dark", { width: 200, frequency: 0.8, rgb: [0.02, 0, 0], gain: 1.6, floor: 0.66 })}; background-position: 0 100%, 0 0; background-repeat: repeat-x, repeat; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.955 0.016 50); --z3-glow: 0 0 transparent; --foreground: #190302; --z3-paper: #fffaf5; --z3-well: #fffaf5; --code-background: #fffaf5; --z3-accent: oklch(0.42 0.16 28); --border: oklch(from var(--z3-raw) 0.5 0.15 h / 0.35); background-image: ${noise("ash-light", { width: 200, frequency: 0.8, rgb: [0.55, 0.05, 0.02], gain: 0.24, floor: 0.1 })}, ${grit("soot", 78, [0.09, 0.01, 0], 1)}, ${grit("char-light", 132, [0.74, 0.07, 0.03], 0.95)}; background-position: 0 0, 0 100%, 0 100%; background-repeat: repeat, repeat-x, repeat-x; }`,
    `${light} [data-chat-composer-surface] { background-color: var(--z3-paper); }`,
    // The charred foot would take a panel's dark text.
    `${light} [data-workspace-area="panel"] { background-color: var(--z3-pane); }`,
    frame(root, "inset 0 0 0 1px var(--z3-hot), var(--z3-glow)"),
    `${root} [data-z3-split] [data-z3-cell][data-focused] [data-chat-header] { background-image: ${HORIZON}; background-position: 0 100%; background-repeat: repeat-x; }`,
  ].join(" ");
};

// Scan lines, a charred title bar over a cold ground, and a red and blue split in place of a frame.
const SCAN = (name: string, fill: string) =>
  texture(
    name,
    12,
    12,
    `<path fill='${fill}' fill-opacity='.03' shape-rendering='crispEdges' d='M0 0h12v1H0zM0 3h12v1H0zM0 6h12v1H0zM0 9h12v1H0z'/>`,
  );
const glitch = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${light}, ${dark} { --z3-band: #2a1c17; --z3-on-band: #f1f4f6; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.18 min(c * 0.35, 0.028) h); background-image: ${SCAN("scan-dark", "#dfe9f2")}; --z3-split-a: #e8392c; --z3-split-b: #7db6ea; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.955 min(c * 0.2, 0.018) h); background-image: ${SCAN("scan-light", "#1b2a38")}; --z3-split-a: #d8291f; --z3-split-b: #2f7fc6; }`,
    frame(root, "inset 1px 1px 0 var(--z3-split-a), inset -1px -1px 0 var(--z3-split-b)"),
  ].join(" ");
};

// A lavender wall, ink line work, and a red stripe under the focused title.
const mural = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${root} { --z3-mural-red: #c22b22; }`,
    `${light} { --z3-pane: oklch(from color-mix(in oklab, var(--z3-raw) 6%, #ebe0ea) l 0.018 322); --foreground: #0d0b10; --message-surface: var(--z3-mural-red); --contrast-message-foreground: #fff6f3; --z3-band: #0d0b10; --z3-on-band: #f7eef5; --z3-wall: #f7eef5; --z3-edge: #0d0b10; --z3-spark: var(--z3-mural-red); --z3-accent: #a01d17; --border: rgb(13 11 16 / 0.22); }`,
    `${dark} { --z3-pane: color-mix(in oklab, var(--z3-raw) 5%, #0c0b0f); --message-surface: var(--z3-mural-red); --contrast-message-foreground: #fff6f3; --z3-band: #d9cbd8; --z3-on-band: #0d0b10; --z3-wall: #0d0b10; --z3-edge: #5d5462; --z3-spark: #df4a3c; --z3-accent: #f0877a; }`,
    `${root} [data-z3-split] [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-mural-red) 3px, var(--z3-wall) 3px 4px, transparent 4px); }`,
    frame(root, "inset 0 0 0 1px var(--z3-band)"),
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-edge); }`,
  ].join(" ");
};

// Quiet navy paper: dotted seams, corner marks, and one gold coin.
const dotted = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    `${root} { --z3-gold: #d2b274; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) calc(0.2 + l * 0.06) 0.036 262); --z3-spark: var(--z3-gold); --z3-vivid: oklch(0.88 0.015 262); --code-background: color-mix(in oklab, var(--z3-pane), black 35%); background-image: ${FILM}; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) calc(0.91 + l * 0.04) 0.014 262); --z3-spark: #1b2435; --message-action-foreground: #e9d3a4; }`,
    // Dotted seams in place of hairlines.
    `${root} { --z3-dots: color-mix(in oklab, var(--foreground) 40%, transparent); } ${root}.dark { --z3-dots: rgb(233 238 246 / 0.5); }`,
    `${root} [data-z3-split] [data-z3-cell]:not([data-focused])::before { background-image: radial-gradient(circle, var(--z3-dots) 0 0.6px, transparent 1px), radial-gradient(circle, var(--z3-dots) 0 0.6px, transparent 1px); background-size: calc(var(--z3-inner-left, 0) * 2px) 4px, 4px calc(var(--z3-inner-top, 0) * 2px); background-position: 0 0, 0 0; background-repeat: repeat-y, repeat-x; }`,
    // Tiny marks 3px in from each pane corner, clear of the title bar's buttons; the focused pane's
    // first one is the coin.
    `${root} [data-z3-cell]::after { content: ""; position: absolute; inset: 3px; z-index: 61; pointer-events: none; --z3-dot: radial-gradient(circle, var(--z3-dot-color) 0 0.75px, transparent 1.25px); background: var(--z3-coin, var(--z3-dot) 0 0 / 3px 3px no-repeat), var(--z3-dot) 100% 0 / 3px 3px no-repeat, var(--z3-dot) 0 100% / 3px 3px no-repeat, var(--z3-dot) 100% 100% / 3px 3px no-repeat; }`,
    `${root} [data-z3-split] [data-z3-cell][data-focused]::after { --z3-coin: radial-gradient(circle, var(--z3-gold) 0 2.5px, transparent 3px) 0 0 / 6px 6px no-repeat; }`,
    `${root} { --z3-dot-color: color-mix(in oklab, var(--foreground) 45%, transparent); } ${root}.dark { --z3-dot-color: rgb(255 255 255 / 0.85); }`,
  ].join(" ");
};

// A silver print: grain, steel title bars, and one square of color in the window's corner.
const print = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${root} { --z3-note: #ed7739; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) calc(0.85 + (l - 0.7) * 0.22) 0 0); --foreground: #0e0e0e; --z3-ink: #0e0e0e; --z3-paper: #f8f8f8; --z3-spark: var(--z3-note); --z3-accent: oklch(0.42 0.13 45); --message-surface: #f6f6f6; --border: rgb(14 14 14 / 0.2); --z3-steel: linear-gradient(#fafafa, #cfcfcf 46%, #b4b4b4 54%, #e2e2e2); --z3-on-band: #0e0e0e; --z3-band: #cfcfcf; background-image: ${noise("silver-light", { width: 180, frequency: 0.85, rgb: [0, 0, 0], gain: 0.3, floor: 0.12 })}; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) calc(0.19 + (l - 0.7) * 0.12) 0 0); --z3-spark: var(--z3-note); --z3-accent: oklch(0.78 0.12 50); --message-surface: #3a3a3a; --z3-steel: linear-gradient(#686868, #3e3e3e 46%, #2b2b2b 54%, #4a4a4a); --z3-on-band: #f6f6f6; --z3-band: #3e3e3e; background-image: ${noise("silver-dark", { width: 180, frequency: 0.85, rgb: [1, 1, 1], gain: 0.3, floor: 0.125 })}; }`,
    `${root} [data-z3-split] [data-z3-cell][data-focused] [data-chat-header] { background-image: var(--z3-steel); }`,
    frame(root, "inset 0 0 0 1px var(--z3-note)"),
    `${root} [data-z3-tabs]::before { content: ""; position: absolute; inset: 0 0 auto auto; width: var(--z3-bar); height: var(--z3-bar); pointer-events: none; background-image: linear-gradient(var(--z3-note), var(--z3-note)); }`,
    `${root} [data-z3-tabs] { padding-inline-end: calc(var(--z3-bar) + 0.5rem); }`,
  ].join(" ");
};

// A photocopied page: the pane is the color of the ink, its focused title a strip of newsprint with a
// green margin, its marks stamped red.
const clipping = (scope: Scope) => {
  const { root, light, dark } = scope;
  const specks = (name: string, value: number) =>
    noise(name, {
      width: 240,
      frequency: 0.7,
      rgb: [value, value, value],
      gain: 7,
      floor: 4.9,
      opacity: 0.16,
    });
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${root} { --z3-stamp: #c22a52; --z3-leaf: #0b7a1c; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.215 min(c * 0.6, 0.05) h); --z3-spark: #d8325c; --message-surface: oklch(from var(--z3-raw) 0.38 min(c, 0.085) h); --z3-band: #dddcd5; --z3-on-band: #131313; --code-background: color-mix(in oklab, var(--z3-pane), black 50%); background-image: ${specks("specks-dark", 1)}; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.93 min(c * 0.16, 0.02) h); --z3-spark: var(--z3-stamp); --message-surface: oklch(from var(--z3-raw) 0.83 min(c, 0.055) h); --z3-band: oklch(from var(--z3-raw) 0.4 min(c, 0.1) h); --z3-on-band: #fbfaf5; background-image: ${specks("specks-light", 0)}; }`,
    `${root} [data-app-sidebar] [data-sidebar="sidebar"] { box-shadow: inset 4px 0 0 var(--z3-leaf); }`,
    `${root} [data-z3-split] [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to right, var(--z3-leaf) 4px, transparent 4px); }`,
    frame(root, "inset 0 0 0 1px var(--z3-stamp)"),
  ].join(" ");
};

// A sun-bleached photo: teal that washes out at the bottom, dust, and a rounded print border.
const faded = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.275 min(c * 0.6, 0.05) h); --z3-print: oklch(0.86 0.05 200 / 0.75); --code-background: color-mix(in oklab, var(--z3-pane), black 45%); background-image: ${noise("dust-dark", { width: 280, frequency: 0.5, rgb: [0.85, 1, 1], gain: 9, floor: 6.4, opacity: 0.22 })}, ${FILM}, linear-gradient(oklch(from var(--z3-raw) 0.2 min(c * 0.5, 0.04) h), transparent); background-size: auto, auto, 100% 9rem; background-repeat: repeat, repeat, no-repeat; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.86 min(c * 0.75, 0.07) h); --foreground: #06211f; --z3-print: #fbffff; --message-surface: oklch(from var(--z3-raw) 0.96 min(c * 0.3, 0.025) h); background-image: ${noise("dust-light", { width: 280, frequency: 0.5, rgb: [1, 1, 1], gain: 9, floor: 6.2, opacity: 0.35 })}, ${noise("fade-light", { width: 160, frequency: 0.9, rgb: [0, 0.2, 0.2], gain: 0.28, floor: 0.12 })}, linear-gradient(transparent, rgb(255 255 255 / 0.5)); background-size: auto, auto, 100% 14rem; background-position: 0 0, 0 0, 0 100%; background-repeat: repeat, repeat, no-repeat; }`,
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-frame-radius: 10px; --z3-hue-line: inset 0 0 0 2px var(--z3-print); box-shadow: var(--z3-hue-line); }`,
  ].join(" ");
};

// Gouache on gallery paper: the focused title is bare paper over a rule of the pane's own paint.
const gouache = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    ownMessageInk(scope),
    `${light} { --z3-pane: color-mix(in oklab, var(--z3-raw) 13%, #f4f1e8); --message-surface: oklch(from var(--z3-raw) 0.84 min(c * 1.05, 0.1) h); --contrast-message-foreground: #17180f; --z3-band: #fdfcf8; --z3-paint: oklch(from var(--z3-raw) 0.64 min(c * 1.2, 0.14) h); }`,
    `${dark} { --z3-pane: color-mix(in oklab, var(--z3-raw) 8%, #15161b); --code-background: color-mix(in oklab, var(--z3-pane), black 45%); --message-surface: oklch(from var(--z3-raw) 0.36 min(c * 0.7, 0.06) h); --contrast-message-foreground: #f2efe4; --z3-band: color-mix(in oklab, var(--z3-pane), #f2efe4 6%); --z3-paint: oklch(from var(--z3-raw) 0.72 min(c * 1.1, 0.12) h); }`,
    band(root),
    `${root} [data-z3-split] [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-paint) 1.5px, transparent 1.5px); }`,
    frame(root, "inset 0 0 0 1px var(--z3-paint)"),
  ].join(" ");
};

// One flat color edge to edge with black type: the light ground is the color itself, the dark one
// is black with the color on every mark.
const poster = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    flat(scope),
    `${light} { --z3-pane: var(--z3-raw); --foreground: #070a00; --z3-ink: #070a00; --z3-paper: #f6fbe8; --z3-well: oklch(from var(--z3-raw) 0.95 0.06 h); --code-background: #fbfdf4; --z3-accent: #1d2b00; --z3-spark: #070a00; --z3-vivid: #070a00; --error-foreground: oklch(0.35 0.15 25); --destructive-foreground: var(--error-foreground); --warning-foreground: oklch(0.36 0.09 60); --success-foreground: oklch(0.36 0.1 145); }`,
    `${dark} { --z3-pane: #060801; --z3-paper: #12180a; --code-background: #11160a; --z3-band: var(--z3-raw); --z3-on-band: #070a00; --message-surface: var(--z3-raw); --contrast-message-foreground: #070a00; --z3-edge: color-mix(in oklab, var(--z3-raw) 60%, black); --z3-shade: color-mix(in oklab, var(--z3-raw) 60%, black); --z3-accent: var(--z3-raw); --z3-spark: var(--z3-raw); --z3-vivid: var(--z3-raw); --border: color-mix(in oklab, var(--z3-raw) 28%, transparent); }`,
    `${root}.dark { --z3-shade: #4f7600; }`,
  ].join(" ");
};

// Haze under film grain: one wide, faint glow of the pane's own color from the top, seen through
// a transparent title bar, see-through message bubbles and the glass prompt box. The glow is a
// small step in lightness, so text keeps its contrast.
const DREAM_GRAIN = texture(
  "dream",
  160,
  160,
  `<filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='0.1'/>`,
);
const dream = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    `${light} { --z3-tint: 14%; --z3-glow: oklch(from var(--z3-pop) 0.9 min(c, 0.06) h); }`,
    `${dark} { --z3-tint: 10%; --z3-glow: oklch(from var(--z3-pop) 0.26 min(c, 0.05) h); }`,
    `${light}, ${dark} { --message-surface: color-mix(in oklab, var(--z3-pop) 22%, color-mix(in oklab, var(--z3-pane) 70%, transparent)); background-image: ${DREAM_GRAIN}, radial-gradient(140% 125% at 50% 0%, color-mix(in oklab, var(--z3-glow) 35%, transparent), transparent 80%); background-size: 160px 160px, 100% 48%; background-repeat: repeat, no-repeat; }`,
    // Glass rims in place of the hairline dividers: a faint highlight on each pane's top and left
    // inner edges and a soft shade on its bottom and right, so a seam between panes reads as a ridge.
    `${root} [data-z3-cell]::before { background-image: none; }`,
    `${root} [data-z3-cell]::after { content: ""; position: absolute; inset: 0; z-index: 60; pointer-events: none; box-shadow: inset 1px 1px 0 var(--z3-rim-light), inset -1px -1px 0 var(--z3-rim-shade); }`,
    `${root} { --z3-rim-light: rgb(255 255 255 / 0.35); --z3-rim-shade: rgb(23 17 31 / 0.1); } ${root}.dark { --z3-rim-light: rgb(255 255 255 / 0.06); --z3-rim-shade: rgb(0 0 0 / 0.4); }`,
    // The focused pane's frame is a lit glass edge: a brighter highlight, its color on the far
    // edges, and a faint inner glow. A lone pane needs no frame.
    `${light} { --z3-focus-ring: inset 1px 1px 0 rgb(255 255 255 / 0.8), inset -1px -1px 0 color-mix(in oklab, var(--z3-ink) 24%, transparent), inset 0 0 22px color-mix(in oklab, var(--z3-raw) 26%, transparent); }`,
    `${dark} { --z3-focus-ring: inset 1px 1px 0 rgb(255 255 255 / 0.2), inset -1px -1px 0 rgb(255 255 255 / 0.07), inset 0 0 24px color-mix(in oklab, var(--z3-raw) 17%, transparent); --z3-well: color-mix(in oklab, var(--z3-pane), var(--foreground) 13%); --code-background: var(--z3-pane); }`,
    // The frame rounds its corners and takes the place of the pane's rim, so a seam carries at
    // most two lines (z3.css rounds it to 16px at a window corner).
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-frame-radius: 10px; inset: 0; box-shadow: var(--z3-focus-ring); }`,
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::after { box-shadow: none; }`,
    // Move hints are soft light strips on the edge, glowing in the neighbor's color.
    `${root} [data-z3-move-hint] { --z3-hint-depth: 3px; --z3-hint-length: 28px; --z3-hint-past: 0px; border-radius: 9999px; box-shadow: 0 0 10px 1px color-mix(in oklab, var(--z3-hint) 65%, transparent); }`,
  ].join(" ");
};

export const LOOKS: Record<Look, (scope: Scope) => string> = {
  burn,
  clipping,
  dotted,
  dream,
  faded,
  flat,
  glitch,
  gouache,
  mural,
  poster,
  print,
};
