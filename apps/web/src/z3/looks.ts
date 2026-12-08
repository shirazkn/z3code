import { texture } from "./textures";

/** How a palette theme draws its panes. */
export type Look =
  | "burn"
  | "chart"
  | "clipping"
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
  /** The theme's panes and frame-hint carrier in light and in dark mode. */
  readonly light: string;
  readonly dark: string;
}

// Fast deterministic integer hash in [0, 1).
const hash2 = (x: number, y: number, seed: number): number => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** A fine-grained glow that starts at full strength at the top and thins out to nothing. */
const haze = (
  name: string,
  rgb: readonly [number, number, number],
  maxAlpha: number,
  seed: number,
) =>
  texture(name, 256, 120, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const data = img.data;
    for (let y = 0; y < h; y++) {
      const fall = (1 - y / h) ** 2;
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        data[idx] = rgb[0];
        data[idx + 1] = rgb[1];
        data[idx + 2] = rgb[2];
        data[idx + 3] = Math.round(maxAlpha * fall * (0.4 + 0.6 * hash2(x, y, seed)) * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  });

/** Fine low-contrast matte paper/stucco/silver grain baked once at 2x (zero coarse static). */
const matteTooth = (
  name: string,
  size: number,
  rgb: readonly [number, number, number],
  maxAlpha: number,
  seed: number,
  stretchX = 1,
) =>
  texture(name, size, size, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const data = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const sx = Math.floor(x / stretchX);
        const n = (hash2(sx, y, seed) + hash2(sx + 1, y, seed + 17)) * 0.5;
        if (n < 0.54) continue;
        const a = Math.round(((n - 0.54) / 0.46) * maxAlpha * 255);
        const idx = (y * w + x) * 4;
        data[idx] = rgb[0];
        data[idx + 1] = rgb[1];
        data[idx + 2] = rgb[2];
        data[idx + 3] = a;
      }
    }
    ctx.putImageData(img, 0, 0);
  });

/** Sparse 16mm analog emulsion flecks & faint hairline fibers (much quieter than raw noise). */
const analogDust = (
  name: string,
  rgb: readonly [number, number, number],
  maxAlpha: number,
  count: number,
  seed: number,
) =>
  texture(name, 280, 280, (ctx, w, h) => {
    for (let i = 0; i < count; i++) {
      const x = hash2(i, 1, seed) * w;
      const y = hash2(i, 2, seed + 3) * h;
      const a = maxAlpha * (0.35 + hash2(i, 3, seed + 7) * 0.65);
      ctx.fillStyle = `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a.toFixed(3)})`;
      const kind = hash2(i, 4, seed + 11);
      if (kind > 0.92) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(hash2(i, 5, seed + 13) * Math.PI);
        ctx.fillRect(0, 0, 4 + hash2(i, 6, seed + 17) * 5, 1);
        ctx.restore();
      } else {
        const sz = kind > 0.72 ? 2 : 1;
        ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
      }
    }
  });

const FILM = matteTooth("film-grain", 160, [0, 0, 0], 0.18, 251);

/** A pane whose ground shows through its title bar and chat area. */
const seeThrough = ({ root, light, dark }: Scope) =>
  `${light}, ${dark} { --app-chrome-background: transparent; --toolbar-background: transparent; } ${light} > [data-slot="sidebar-inset"], ${light} > [data-slot="sidebar-inset"] > .bg-background, ${light} [data-workspace-area], ${root} [data-z3-cell] [data-chat-header] { background-color: transparent; background-image: none; }`;

// Split-only focused title bar (kept for `flat` so settled themes stay unchanged).
const bandSplit = (theme: string) =>
  `${theme} [data-z3-split] [data-z3-cell][data-focused] [data-chat-header] { background-color: var(--z3-band); }`;

// Focused title bar in both splits and lone panes (includes [data-z3-hue] to outrank `seeThrough`).
const band = (theme: string) =>
  `${theme} [data-z3-cell][data-z3-hue][data-focused] [data-chat-header] { background-color: var(--z3-band); }`;

/** Split-only inverted title bar text (for `flat`). */
const onBandSplit = (theme: string) =>
  `${theme} [data-z3-split] [data-z3-cell][data-focused] :is([data-chat-header], [data-workspace-titlebar-controls]:not(:has(> [aria-hidden="false"])), [data-z3-artifact]) { color: var(--z3-on-band); --z3-band-mark: currentcolor; --contrast-foreground: var(--z3-on-band); --contrast-toolbar-foreground: var(--z3-on-band); --contrast-muted-foreground: color-mix(in oklab, var(--z3-on-band) 80%, var(--z3-band)); --contrast-secondary-label: var(--contrast-muted-foreground); --contrast-icon-muted: var(--contrast-muted-foreground); }`;

/** Text on the focused title bar (split or lone), and the buttons over it. */
const onBand = (theme: string) =>
  `${theme} [data-z3-cell][data-z3-hue][data-focused] :is([data-chat-header], [data-workspace-titlebar-controls]:not(:has(> [aria-hidden="false"])), [data-z3-artifact]) { color: var(--z3-on-band); --z3-band-mark: currentcolor; --contrast-foreground: var(--z3-on-band); --contrast-toolbar-foreground: var(--z3-on-band); --contrast-muted-foreground: color-mix(in oklab, var(--z3-on-band) 82%, var(--z3-band)); --contrast-secondary-label: var(--contrast-muted-foreground); --contrast-icon-muted: var(--contrast-muted-foreground); }`;

// Muted text a few steps under the pane's own text color, for grounds far from the canvas. The
// contrast colors are set as well: index.css computes them once, on the root.
const MUTED = `--z3-muted: color-mix(in oklab, var(--foreground) 82%, var(--z3-pane)); --muted-foreground: var(--z3-muted); --contrast-muted-foreground: var(--z3-muted); --contrast-placeholder: var(--z3-muted); --contrast-secondary-label: var(--z3-muted); --contrast-icon-muted: var(--z3-muted);`;

/**
 * Chips and links in a user message take its text color. themePalette.ts sets the chip color only
 * for a theme whose own message colors are inverted; markdown file chips skip it.
 */
const ownMessageInk = ({ light, dark }: Scope) =>
  `${light}, ${dark} { --context-chip-message: var(--contrast-message-foreground); } ${light} [data-user-message-bubble], ${dark} [data-user-message-bubble] { --context-chip-message-ink: var(--contrast-message-foreground); --info-foreground: var(--contrast-message-foreground); --contrast-muted-foreground: color-mix(in oklab, var(--contrast-message-foreground) 93%, var(--message-surface)); } ${dark} [data-chat-composer-surface] { --context-chip-message-ink: var(--contrast-foreground); }`;

// Flat crayon, after play.date: full-color grounds, an inverted title bar and active tab, no fades or
// gradients, and hard unblurred shadows in each pane's own color, deep on light and bright on dark.
const flat = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    `${light}, ${dark} { ${MUTED} }`,
    ownMessageInk(scope),
    // No fades: content meets the title bar at a hard edge.
    `${light}, ${dark} { --workspace-titlebar-scroll-fade-height: 0px; --contrast-border: var(--border); }`,
    bandSplit(root),
    onBandSplit(root),
    `${root} { --z3-composer-drop: 3px; --z3-composer-drop-x: 3px; }`,
    `${light} { --z3-shade: oklch(from var(--z3-pop) 0.6 min(c * 1.1, 0.13) h); } ${dark} { --z3-shade: var(--z3-band); }`,
    `${light}, ${dark} { --z3-composer-shadow: 3px 3px 0 0 var(--z3-shade); }`,
    `${light} { --z3-pane: oklch(from var(--z3-pop) 0.89 min(c * 0.5, 0.06) h); --foreground: var(--z3-ink); --message-surface: var(--z3-ink); --contrast-message-foreground: var(--z3-paper); --z3-accent: oklch(from var(--z3-pop) 0.45 min(c * 1.3, 0.2) h); --z3-band: var(--z3-ink); --z3-on-band: var(--z3-paper); --z3-edge: var(--z3-ink); --border: color-mix(in oklab, var(--z3-ink) 22%, transparent); }`,
    `${dark} { --z3-pane: oklch(from var(--z3-pop) 0.135 min(c * 0.32, 0.032) h); --z3-paper: oklch(from var(--z3-pop) 0.185 min(c * 0.32, 0.032) h); --z3-ink: oklch(from var(--z3-raw) 0.14 min(c * 0.15, 0.014) h); --code-background: oklch(from var(--z3-pane) calc(l - 0.04) calc(c * 0.7) h); --z3-band: oklch(from var(--z3-pop) 0.74 min(c * 0.72, 0.1) h); --z3-on-band: var(--z3-ink); --message-surface: var(--z3-band); --contrast-message-foreground: var(--z3-ink); --z3-edge: var(--z3-band); --error-foreground: oklch(0.82 0.11 22); --destructive-foreground: var(--error-foreground); --border: color-mix(in oklab, black 55%, transparent); }`,
    `${light} [data-chat-composer-surface], ${dark} [data-chat-composer-surface] { background-color: var(--z3-paper); }`,
    `${root} :is(.dropdown-glass, .dialog-glass) { --glass-opacity: 100%; --z3-shade: var(--foreground); border-color: var(--z3-shade); box-shadow: 3px 3px 0 0 var(--z3-shade); }`,
    `${root}.dark :is(.dropdown-glass, .dialog-glass) { --z3-shade: color-mix(in oklab, var(--foreground) 45%, var(--background)); }`,
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-shade); }`,
  ].join(" ");
};

// The cover's one red in the frame, the rule under the title, the active tab's edge and the send
// button, over near-black with a red glow (dark) or sunlit paper (light). No text sits on the red:
// on a mid-luminance red neither white nor black text reads well. The tab takes the glowing ground.
const HAZE_DARK = haze("burn-haze-dark-v2", [190, 26, 14], 0.5, 127);
const ASH_DARK = matteTooth("burn-ash-dark-v2", 180, [255, 120, 96], 0.04, 307);
const ASH_LIGHT = matteTooth("burn-ash-light", 180, [110, 26, 16], 0.045, 311);

const burn = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light}, ${dark} { ${MUTED} --z3-red: #cb2015; --z3-band: transparent; --z3-on-band: var(--foreground); --z3-frame-color: var(--z3-red); --z3-spark: var(--z3-red); --contrast-message-foreground: #f6e9d2; }`,
    `${dark} { --workspace-titlebar-scroll-fade-height: 0.625rem; --z3-pane: oklch(from var(--z3-raw) calc(0.085 + l * 0.035) 0.026 27); --message-surface: oklch(from var(--z3-red) 0.31 0.115 h); --z3-accent: oklch(from var(--z3-raw) 0.76 0.12 min(h, 45)); --border: oklch(0.5 0.14 27 / 0.28); background-image: ${HAZE_DARK}, ${ASH_DARK}; background-repeat: repeat-x, repeat; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) calc(0.962 + l * 0.01) 0.01 62); --foreground: #170403; --z3-paper: #fffcf7; --z3-well: #fffdf9; --code-background: #fffdf9; --message-surface: #2d0402; --z3-accent: oklch(0.44 0.17 28); --border: rgb(23 4 3 / 0.16); background-image: ${ASH_LIGHT}; background-repeat: repeat; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-red) 1.5px, transparent 1.5px); }`,
    `${dark} [data-slot="composer-shell"] { --chat-composer-glass-surface: oklch(from var(--z3-pane) calc(l + 0.03) c h); --chat-composer-outline: rgb(203 32 21 / 0.5); }`,
    `${light} [data-slot="composer-shell"] { --chat-composer-glass-surface: var(--z3-paper); --chat-composer-outline: rgb(23 4 3 / 0.2); }`,
    // The focused prompt box glows like an ember.
    `${dark} { --z3-composer-shadow: 0 0 28px -6px rgb(203 32 21 / 0.6); }`,
    `${root} { --z3-tab-radius: 5px; }`,
    `${light} { --z3-tab-fill: color-mix(in oklab, var(--z3-red) 10%, transparent); --z3-tab-ink: var(--foreground); --z3-tab-edge: inset 0 0 0 1px color-mix(in oklab, var(--z3-red) 34%, transparent); }`,
    `${dark} { --z3-tab-fill: color-mix(in oklab, var(--z3-red) 22%, transparent); --z3-tab-ink: var(--foreground); --z3-tab-edge: inset 0 0 0 1px color-mix(in oklab, var(--z3-red) 46%, transparent); }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #2d0402; color: #f6e9d2; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #f6e9d2; color: #2d0402; }`,
  ].join(" ");
};

// The title bar is the opposite of the ground, as ice peaks stand against a black sky: ice on
// near-black, black sky on snow. The glitch is one misregistration: the prompt box casts a hard 2 px
// vermilion copy to its left and a glacier-blue one to its right.
const GLACIER_GRAIN = matteTooth("kida-grain", 160, [220, 236, 248], 0.022, 331);

const glitch = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${root} { --z3-split-a: #c9392f; --z3-split-b: #6e8da8; } ${root}.dark { --z3-split-b: #3f6d96; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) calc(0.1 + l * 0.025) 0.012 245); --z3-band: #bbc3c4; --z3-on-band: #0a1118; background-image: ${GLACIER_GRAIN}; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) calc(0.935 + l * 0.035) 0.012 240); --z3-band: #14181d; --z3-on-band: #e5e6e3; }`,
    `${light}, ${dark} { --z3-composer-shadow: -2px 0 0 0 var(--z3-split-a), 2px 0 0 0 var(--z3-split-b); }`,
    `${root} [data-z3-tab-badge] { border-radius: 0; }`,
  ].join(" ");
};

// A hard-edged mural in its three paints: red, black and chalk. The title bar takes the wall's
// white (light) or black (dark) over a 3 px red stripe; text never sits on the red.
const STUCCO_LIGHT = matteTooth("mural-stucco-light", 180, [56, 36, 34], 0.032, 347);
const STUCCO_DARK = matteTooth("mural-stucco-dark", 180, [242, 224, 218], 0.026, 349);

const mural = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light} { --z3-pane: color-mix(in oklab, var(--z3-raw) 3%, #faf6f2); --foreground: #161113; --z3-mural-red: #a52423; --message-surface: #08080a; --contrast-message-foreground: #f0e9ec; --z3-band: #ffffff; --z3-on-band: #161113; --z3-edge: rgb(22 17 19 / 0.34); --z3-frame: #161113; --z3-spark: var(--z3-mural-red); --z3-accent: #9e1f19; --border: rgb(22 17 19 / 0.15); background-image: ${STUCCO_LIGHT}; }`,
    `${dark} { --z3-pane: color-mix(in oklab, var(--z3-raw) 4%, #0b0a0a); --code-background: color-mix(in oklab, var(--z3-pane), black 36%); --z3-mural-red: #a52423; --message-surface: #46363f; --contrast-message-foreground: #f0e9ec; --z3-band: #08080a; --z3-on-band: #f0e9ec; --z3-edge: rgb(242 224 220 / 0.24); --z3-frame: #e3d9cc; --z3-spark: var(--z3-mural-red); --z3-accent: #e0918a; --border: rgb(242 224 220 / 0.12); background-image: ${STUCCO_DARK}; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-mural-red) 3px, transparent 3px); }`,
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-edge); }`,
    `${root} { --z3-tab-radius: 5px; }`,
    `${light} { --z3-tab-fill: color-mix(in oklab, var(--z3-mural-red) 11%, transparent); --z3-tab-ink: var(--foreground); --z3-tab-edge: inset 0 0 0 1px color-mix(in oklab, var(--z3-mural-red) 28%, transparent); }`,
    `${dark} { --z3-tab-fill: color-mix(in oklab, var(--z3-mural-red) 24%, transparent); --z3-tab-ink: var(--foreground); --z3-tab-edge: inset 0 0 0 1px color-mix(in oklab, var(--z3-mural-red) 48%, transparent); }`,
    `${root} [data-z3-tab-badge] { border-radius: 0; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #08080a; color: #f0e9ec; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #f0e9ec; color: #08080a; }`,
  ].join(" ");
};

// A line chart printed on paper: the cover's navy title bar on a 2 px brass horizon, over
// slate-navy card (dark) or toothy parchment (light) and a silver (dark) or navy (light) frame.
// The prompt box is a sheet lifted off the page by a soft shadow.
const CHART_PAPER = matteTooth("chart-paper-light", 180, [27, 36, 53], 0.04, 503);

const chart = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${root} { --z3-gold: #cdaf73; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) calc(0.15 + l * 0.02) 0.03 262); --z3-band: #1b2435; --z3-on-band: #e6ebf3; --z3-spark: var(--z3-gold); --z3-chart-line: #9699a1; --z3-vivid: var(--z3-chart-line); --message-surface: oklch(from var(--z3-raw) 0.32 0.032 262); --code-background: color-mix(in oklab, var(--z3-pane), black 42%); background-image: ${FILM}; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) calc(0.948 + l * 0.016) 0.012 85); --foreground: #141b29; --z3-paper: #fdfcf8; --z3-well: color-mix(in oklab, var(--z3-pane), #fdfcf8 55%); --code-background: var(--z3-well); --message-surface: oklch(from var(--z3-raw) 0.9 0.024 262); --contrast-message-foreground: #141b29; --z3-band: #1b2435; --z3-on-band: #f1ece1; --z3-spark: #1b2435; --z3-chart-line: #1b2435; --z3-vivid: var(--z3-chart-line); --message-action-foreground: #e6cf9c; --border: rgb(27 36 53 / 0.16); background-image: ${CHART_PAPER}; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-gold) 2px, transparent 2px); }`,
    `${root} { --z3-tab-radius: 5px; }`,
    `${light} { --z3-tab-fill: color-mix(in oklab, #1b2435 11%, transparent); --z3-tab-ink: var(--foreground); --z3-tab-edge: inset 0 0 0 1px color-mix(in oklab, #1b2435 22%, transparent); --z3-composer-shadow: 0 1px 0 0 rgb(27 36 53 / 0.06), 0 10px 22px -14px rgb(27 36 53 / 0.5); }`,
    `${dark} { --z3-tab-fill: color-mix(in oklab, var(--z3-chart-line) 18%, transparent); --z3-tab-ink: var(--foreground); --z3-tab-edge: inset 0 0 0 1px color-mix(in oklab, var(--z3-gold) 42%, transparent); --z3-composer-shadow: 0 12px 26px -16px rgb(0 0 0 / 0.95); }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-gold); color: #1b2435; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-gold); color: #111827; }`,
  ].join(" ");
};

// Flat B&W print with one tangerine rule: pure grays, a black (light) or white (dark) frame and hard
// unblurred shadows of the same ink, and an orange rule under the title.
const print = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${root} { --z3-note: #ed7739; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) calc(0.925 + (l - 0.7) * 0.12) 0 0); --foreground: #111111; --z3-ink: #111111; --z3-paper: #ffffff; --z3-spark: var(--z3-note); --z3-accent: oklch(0.45 0.15 44); --message-surface: #ffffff; --border: rgb(17 17 17 / 0.18); --z3-band: #ffffff; --z3-on-band: #111111; --z3-frame: #151515; --z3-shade: #111111; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) calc(0.145 + (l - 0.7) * 0.055) 0 0); --z3-well: #111111; --code-background: #0b0b0b; --z3-spark: var(--z3-note); --z3-accent: #df8856; --message-surface: #1e1e1e; --z3-band: #0d0d0d; --z3-on-band: #f2f2f2; --z3-frame: #d6d6d6; --z3-shade: #d6d6d6; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-note) 2.5px, transparent 2.5px); }`,
    `${root} { --z3-composer-drop: 3px; --z3-composer-drop-x: 3px; --z3-tab-radius: 5px; }`,
    `${light} { --z3-composer-shadow: 3px 3px 0 0 var(--z3-shade); --z3-tab-fill: rgb(17 17 17 / 0.08); --z3-tab-ink: var(--foreground); --z3-tab-edge: inset 0 0 0 1px rgb(17 17 17 / 0.22); }`,
    `${dark} { --z3-composer-shadow: 3px 3px 0 0 var(--z3-shade); --z3-tab-fill: rgb(242 242 242 / 0.12); --z3-tab-ink: var(--foreground); --z3-tab-edge: inset 0 0 0 1px rgb(214 214 214 / 0.28); }`,
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-shade); }`,
    `${root} :is(.dropdown-glass, .dialog-glass) { --glass-opacity: 100%; border-color: #111111; box-shadow: 3px 3px 0 0 #111111; }`,
    `${root}.dark :is(.dropdown-glass, .dialog-glass) { border-color: #d6d6d6; box-shadow: 3px 3px 0 0 #d6d6d6; }`,
    `${root} [data-z3-tab-badge] { border-radius: 0; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-note); color: #0c0c0c; }`,
  ].join(" ");
};

// Jewel-toned nocturnal press: each pane has a title bar and frame of its own color over a crimson
// stamp rule; the active tab stays a quiet rounded jewel wash so the title bar leads.
const SPECKS_DARK = analogDust("clip-specks-dark", [244, 240, 234], 0.13, 48, 401);
const SPECKS_LIGHT = matteTooth("clip-paper-light", 180, [42, 34, 48], 0.032, 409);

const clipping = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${root} { --z3-stamp: #c43862; --z3-plum: #3e2861; } ${root}.dark { --z3-stamp: #b8426a; --z3-plum: #7d5ea6; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.13 min(c * 0.6, 0.046) h); --z3-spark: #c64b74; --message-surface: oklch(from var(--z3-raw) 0.23 min(c * 0.78, 0.068) h); --z3-band: oklch(from var(--z3-raw) 0.215 min(c * 0.7, 0.07) h); --z3-frame-color: oklch(from var(--z3-raw) 0.6 min(c * 0.9, 0.1) h); --z3-on-band: #f0ebe2; --code-background: color-mix(in oklab, var(--z3-pane), black 46%); background-image: ${SPECKS_DARK}; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.935 min(c * 0.16, 0.02) h); --z3-spark: var(--z3-stamp); --message-surface: oklch(from var(--z3-raw) 0.84 min(c * 0.85, 0.05) h); --z3-band: oklch(from var(--z3-raw) 0.27 min(c * 0.75, 0.075) h); --z3-frame-color: var(--z3-band); --z3-on-band: #f6f4fa; background-image: ${SPECKS_LIGHT}; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-stamp) 2px, transparent 2px); }`,
    `${root} { --z3-tab-radius: 5px; }`,
    `${light} { --z3-tab-fill: color-mix(in oklab, var(--z3-raw) 13%, transparent); --z3-tab-ink: var(--foreground); --z3-tab-edge: inset 0 0 0 1px color-mix(in oklab, var(--z3-raw) 24%, transparent); }`,
    `${dark} { --z3-tab-fill: color-mix(in oklab, var(--z3-raw) 24%, transparent); --z3-tab-ink: var(--z3-on-band); --z3-tab-edge: inset 0 0 0 1px color-mix(in oklab, var(--z3-frame-color) 38%, transparent); }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-plum); color: #f6f4fa; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #634889; color: #f6f2fa; }`,
  ].join(" ");
};

// A faded print of one teal: a deep teal title bar, active tab and 2 px frame over teal-black (dark)
// or sun-bleached teal (light), with sparse 16mm dust.
const BOARDS_DUST_DARK = analogDust("boards-dust-dark", [214, 236, 232], 0.12, 36, 431);
const BOARDS_DUST_LIGHT = analogDust("boards-dust-light", [255, 252, 244], 0.22, 40, 439);
const BOARDS_GRAIN_LIGHT = matteTooth("boards-grain-light", 160, [8, 46, 44], 0.032, 443);

const faded = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.15 min(c * 0.45, 0.034) h); --z3-band: oklch(from var(--z3-raw) 0.46 min(c * 0.8, 0.065) h); --z3-on-band: #e2f2f0; --z3-print: var(--z3-band); --code-background: color-mix(in oklab, var(--z3-pane), black 45%); background-image: ${BOARDS_DUST_DARK}, ${FILM}, linear-gradient(oklch(from var(--z3-raw) 0.105 min(c * 0.35, 0.026) h), transparent); background-size: auto, auto, 100% 9rem; background-repeat: repeat, repeat, no-repeat; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.915 min(c * 0.45, 0.034) h); --z3-well: color-mix(in oklab, var(--z3-pane), #fcfcf8 66%); --code-background: var(--z3-well); --foreground: #072220; --z3-band: oklch(from var(--z3-raw) 0.42 min(c * 0.8, 0.07) h); --z3-on-band: #eef8f6; --z3-print: var(--z3-band); --message-surface: oklch(from var(--z3-raw) 0.96 min(c * 0.25, 0.022) h); background-image: ${BOARDS_DUST_LIGHT}, ${BOARDS_GRAIN_LIGHT}; background-repeat: repeat, repeat; }`,
    `${root}:not(.dark):not([data-z3-mode]) [data-z3-split] [data-z3-cell]:not([data-focused])::before { --z3-veil: 28%; --z3-veil-color: oklch(from var(--background) calc(l - 0.14) calc(c * 0.65) h); }`,
    `${root} [data-z3-tab-badge] { border-radius: 3px; }`,
  ].join(" ");
};

// Gouache on paper: each pane's pigment, deep (dark) or washed into white paper (light), with one
// tone of it in the rule under the focused title, the frame and the active tab's edge.
const PAPER_LIGHT = matteTooth("gouache-paper-light", 160, [68, 56, 36], 0.03, 461);
const PAPER_DARK = matteTooth("gouache-paper-dark", 160, [242, 234, 214], 0.024, 467);

const gouache = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.935 min(c * 0.4, 0.045) h); --message-surface: oklch(from var(--z3-raw) 0.84 min(c * 1.05, 0.1) h); --contrast-message-foreground: #17180f; --z3-band: #fcfaf4; --z3-on-band: #17180f; --z3-paint: oklch(from var(--z3-raw) 0.43 min(c * 1.25, 0.14) h); background-image: ${PAPER_LIGHT}; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.145 min(c * 0.32, 0.03) h); --code-background: color-mix(in oklab, var(--z3-pane), #050705 42%); --z3-well: color-mix(in oklab, var(--z3-pane), #efede5 6%); --message-surface: oklch(from var(--z3-raw) 0.27 min(c * 0.8, 0.07) h); --contrast-message-foreground: #efede5; --z3-band: oklch(from var(--z3-pane) 0.2 calc(c * 1.15) h); --z3-on-band: #efede5; --z3-paint: oklch(from var(--z3-raw) 0.56 min(c * 1.0, 0.11) h); background-image: ${PAPER_DARK}; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-paint) 2px, transparent 2px); }`,
    `${light}, ${dark} { --z3-tab-edge: inset 0 0 0 1.5px var(--z3-paint); }`,
    `${root} [data-z3-tab-badge] { border-radius: 4px; }`,
    `${root}:not(.dark) [data-z3-tab-group][data-active-tab] [data-z3-tab-badge][data-z3-hue] { background-color: oklch(from var(--z3-raw) 0.44 min(c * 1.25, 0.15) h); color: #faf9f4; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge][data-z3-hue] { background-color: oklch(from var(--z3-raw) 0.64 min(c * 1.05, 0.12) h); color: #12100b; }`,
  ].join(" ");
};

// Blunt flat poster: one acid green and black, a solid title bar and square active tab, condensed
// tab labels and hard unblurred shadows, black on green (light) and green on black (dark).
const poster = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    `${light}, ${dark} { ${MUTED} --workspace-titlebar-scroll-fade-height: 0px; --contrast-border: var(--border); }`,
    `${root} [data-z3-cell] .messages-timeline-scroll { padding-top: 0.625rem; }`,
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light} { --z3-pane: var(--z3-raw); --foreground: #070a00; --z3-ink: #070a00; --z3-paper: #f6fbe8; --z3-well: oklch(from var(--z3-raw) 0.955 0.045 h); --code-background: #fafdf2; --z3-accent: #182500; --z3-spark: #070a00; --z3-vivid: #070a00; --z3-band: #070a00; --z3-on-band: #a2df34; --message-surface: #070a00; --contrast-message-foreground: #f6fbe8; --z3-edge: #070a00; --border: rgb(7 10 0 / 0.22); --error-foreground: oklch(0.28 0.13 25); --destructive-foreground: var(--error-foreground); --warning-foreground: oklch(0.36 0.09 60); --success-foreground: oklch(0.36 0.1 145); }`,
    `${dark} { --z3-pane: #050701; --z3-paper: #0c1105; --code-background: #0a0e04; --z3-well: #0d1206; --z3-band: var(--z3-raw); --z3-on-band: #070a00; --message-surface: var(--z3-band); --contrast-message-foreground: #070a00; --z3-edge: var(--z3-band); --z3-accent: oklch(from var(--z3-raw) 0.76 0.175 h); --z3-spark: var(--z3-band); --z3-vivid: var(--z3-band); --border: color-mix(in oklab, var(--z3-raw) 22%, transparent); --error-foreground: oklch(0.82 0.11 22); --destructive-foreground: var(--error-foreground); }`,
    `${light} [data-chat-composer-surface], ${dark} [data-chat-composer-surface] { background-color: var(--z3-paper); }`,
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-edge); }`,
    `${root} { --z3-composer-drop: 3px; --z3-composer-drop-x: 3px; }`,
    `${light}, ${dark} { --z3-composer-shadow: 3px 3px 0 0 var(--z3-edge); }`,
    `${root} :is(.dropdown-glass, .dialog-glass) { --glass-opacity: 100%; border-color: #070a00; box-shadow: 3px 3px 0 0 #070a00; }`,
    `${root}.dark :is(.dropdown-glass, .dialog-glass) { border-color: #8ace00; box-shadow: 3px 3px 0 0 #8ace00; }`,
    `${root}:not(.dark) { --z3-inactive-sat: 1; }`,
    `${root}:not(.dark):not([data-z3-mode]) [data-z3-split] [data-z3-cell]:not([data-focused])::before { --z3-veil: 34%; --z3-veil-color: #dfeec0; }`,
    `${root}:not(.dark) [data-app-sidebar] [data-sidebar="sidebar"] { box-shadow: inset -1px 0 0 #070a00; }`,
    `${root} [data-z3-tabs], ${root} [data-z3-tabs] button, ${root} [data-z3-tab-group] > div > button { font-family: "Arial Narrow", Arial, ui-sans-serif, sans-serif; letter-spacing: -0.02em; }`,
    `${root} [data-z3-tabs]::after { background: #070a00; }`,
    `${root}.dark [data-z3-tabs]::after { background: rgb(138 206 0 / 0.35); }`,
    `${root} [data-z3-tab-badge] { border-radius: 0; font-family: "Arial Narrow", Arial, ui-sans-serif, sans-serif; }`,
  ].join(" ");
};

// Twilight glass under film grain: one flame neon in the frame, the title hairline and the tab's ring,
// and a soft glow in the pane's own color round the focused prompt box that stays clear of the frame,
// so the frame's folds sit on the pane's flat ground.
const DREAM_GRAIN = matteTooth("dream-grain", 160, [255, 255, 255], 0.045, 487);

const dream = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    `${light} { --z3-tint: 12%; --z3-glow: oklch(from var(--z3-pop) 0.91 min(c * 0.8, 0.05) h); --z3-band-mark: var(--z3-accent); }`,
    `${dark} { --z3-tint: 10%; --z3-glow: oklch(from var(--z3-pop) 0.21 min(c * 0.8, 0.072) h); --z3-band-mark: var(--z3-accent); --z3-well: color-mix(in oklab, var(--z3-pane), var(--foreground) 9%); --code-background: color-mix(in oklab, var(--z3-pane), black 26%); }`,
    `${light}, ${dark} { --z3-frame-up-fill: color-mix(in oklab, var(--z3-glow) 44%, var(--z3-pane)); --message-surface: color-mix(in oklab, var(--z3-pop) 18%, color-mix(in oklab, var(--z3-pane) 76%, transparent)); background-image: ${DREAM_GRAIN}, radial-gradient(140% 115% at 50% 0%, color-mix(in oklab, var(--z3-glow) 44%, transparent), transparent 76%); background-size: 160px 160px, 100% 54%; background-repeat: repeat, no-repeat; }`,
    `${light} { --z3-frame-color: #e0532f; } ${dark} { --z3-frame-color: #f27a52; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to right, transparent, color-mix(in oklab, var(--z3-frame-color) 45%, transparent) 18% 82%, transparent); background-size: 100% 1px; background-position: 0 100%; background-repeat: no-repeat; }`,
    `${root} { --z3-line: rgb(86 74 146 / 0.16); } ${root}.dark { --z3-line: rgb(255 255 255 / 0.1); }`,
    `${light}, ${dark} { --z3-halo: oklch(from var(--z3-pop) 0.62 min(c, 0.13) h / 0.42); --z3-tab-fill: color-mix(in oklab, var(--z3-glow) 72%, transparent); --z3-tab-ink: var(--foreground); --z3-composer-shadow: 0 0 22px -6px var(--z3-halo); }`,
    // The tab row scrolls, so an outer glow on the tab would be cut square: the tab keeps its ring.
    `${light}, ${dark} { --z3-tab-edge: inset 0 0 0 1.5px var(--z3-frame-color); }`,
    `${root} [data-z3-tab-badge] { border-radius: 9999px; }`,
  ].join(" ");
};

export const LOOKS: Record<Look, (scope: Scope) => string> = {
  burn,
  chart,
  clipping,
  dream,
  faded,
  flat,
  glitch,
  gouache,
  mural,
  poster,
  print,
};
