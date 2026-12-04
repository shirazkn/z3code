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

// Interleaved gradient noise blended with white hash breaks any regular lattice while staying crisp.
const stippleNoise = (x: number, y: number, seed: number): number => {
  const v = 52.9829189 * ((0.06711056 * x + 0.00583715 * y) % 1);
  return 0.5 * (v - Math.floor(v)) + 0.5 * hash2(x, y, seed);
};

// Horizontally wrap-seamless 2D value noise for organic contours and density patches.
const valueNoiseX = (x: number, y: number, periodX: number, seed: number): number => {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const wrap = (n: number) => ((n % periodX) + periodX) % periodX;
  const wx0 = wrap(x0);
  const wx1 = wrap(x0 + 1);
  const a = hash2(wx0, y0, seed);
  const b = hash2(wx1, y0, seed);
  const c = hash2(wx0, y0 + 1, seed);
  const d = hash2(wx1, y0 + 1, seed);
  return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy;
};

/** Tight 2x charred micro-stipple & sparse embers hugging the bottom 7px of the burn header. */
const sootHeader = (
  name: string,
  sootRgb: readonly [number, number, number],
  sparkRgb: readonly [number, number, number],
) =>
  texture(name, 512, 7, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const data = img.data;
    const set = (x: number, y: number, rgb: readonly [number, number, number], alpha: number) => {
      if (y < 0 || y >= h) return;
      const idx = (y * w + (((x % w) + w) % w)) * 4;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = Math.round(alpha * 255);
    };
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      const tooth = 2.6 + Math.sin(t * 7 + 0.8) * 1.2 + Math.sin(t * 19 - 0.5) * 0.8;
      for (let y = 0; y < h; y++) {
        const fromBottom = h - 1 - y;
        if (fromBottom < tooth) {
          const density = Math.pow(1 - fromBottom / (tooth + 2.2), 1.6);
          if (stippleNoise(x, y, 127) < density * 0.88) {
            const isSpark = fromBottom >= 1 && hash2(x, y, 131) < 0.05;
            set(x, y, isSpark ? sparkRgb : sootRgb, isSpark ? 0.94 : 0.8);
          }
        } else if (fromBottom < tooth + 3.2 && hash2(x, y, 137) < 0.022) {
          set(x, y, hash2(x, y, 139) < 0.45 ? sparkRgb : sootRgb, 0.72);
        }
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

/** Tapered dry-brush stroke alpha mask drawn at natural 420x4px width (never stretched). */
const DRY_BRUSH = texture("gouache-brush", 420, 4, (ctx, w, h) => {
  const img = ctx.createImageData(w, h);
  const data = img.data;
  for (let y = 0; y < h; y++) {
    const rowEnd = 0.64 + hash2(0, y, 211) * 0.24;
    const rowWeight = y === 0 || y === h - 1 ? 0.52 : y === 1 || y === h - 2 ? 0.85 : 1;
    for (let x = 0; x < w; x++) {
      const u = x / w;
      if (u > rowEnd + 0.08) continue;
      let alpha = rowWeight;
      if (u < 0.015) alpha *= u / 0.015;
      if (u > 0.46) {
        const fade = Math.max(0, 1 - (u - 0.46) / Math.max(0.08, rowEnd - 0.46));
        const tooth = valueNoiseX(x / 7, y * 1.3, Math.round(w / 7), 223);
        alpha *= fade * (tooth > 0.32 + (1 - fade) * 0.45 ? 1 : 0.15);
      } else if (y === 0 || y === h - 1) {
        const edge = valueNoiseX(x / 10, y, Math.round(w / 10), 227);
        alpha *= edge > 0.42 ? 0.85 : 0.18;
      }
      if (alpha <= 0.04) continue;
      const idx = (y * w + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.min(255, Math.round(alpha * 255));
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

// Full-color grounds, sharp ink shadows, opaque popups, inverted focused header and active tab.
const flat = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    `${light}, ${dark} { ${MUTED} }`,
    ownMessageInk(scope),
    // No fades: content meets the title bar at a hard edge.
    `${light}, ${dark} { --workspace-titlebar-scroll-fade-height: 0px; --contrast-border: var(--border); }`,
    bandSplit(root),
    onBandSplit(root),
    `${light} { --z3-pane: oklch(from var(--z3-pop) 0.89 min(c * 0.5, 0.06) h); --foreground: var(--z3-ink); --message-surface: var(--z3-ink); --contrast-message-foreground: var(--z3-paper); --z3-accent: oklch(from var(--z3-pop) 0.45 min(c * 1.3, 0.2) h); --z3-band: var(--z3-ink); --z3-on-band: var(--z3-paper); --z3-shade: var(--z3-ink); --z3-edge: var(--z3-ink); --border: color-mix(in oklab, var(--z3-ink) 22%, transparent); }`,
    `${dark} { --z3-pane: oklch(from var(--z3-pop) 0.135 min(c * 0.32, 0.032) h); --z3-paper: oklch(from var(--z3-pop) 0.185 min(c * 0.32, 0.032) h); --z3-ink: oklch(from var(--z3-raw) 0.14 min(c * 0.15, 0.014) h); --code-background: oklch(from var(--z3-pane) calc(l - 0.04) calc(c * 0.7) h); --z3-band: oklch(from var(--z3-pop) 0.62 min(c * 0.36, 0.062) h); --z3-on-band: var(--z3-ink); --message-surface: var(--z3-band); --contrast-message-foreground: var(--z3-ink); --z3-edge: black; --error-foreground: oklch(0.82 0.11 22); --destructive-foreground: var(--error-foreground); --border: color-mix(in oklab, black 55%, transparent); }`,
    `${root} { --z3-composer-drop: 3px; --z3-composer-drop-x: 3px; }`,
    `${light} [data-chat-composer-surface], ${dark} [data-chat-composer-surface] { background-color: var(--z3-paper); }`,
    `${root} :is(.dropdown-glass, .dialog-glass) { --glass-opacity: 100%; box-shadow: 3px 3px 0 0 var(--z3-shade); }`,
    `${root} .dropdown-glass, ${root}:not(.dark) .dialog-glass { border-color: var(--z3-shade); }`,
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-edge); }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: var(--foreground); --contrast-foreground: var(--background); --contrast-muted-foreground: color-mix(in oklab, var(--background) 80%, var(--foreground)); }`,
  ].join(" ");
};

// Deep oxblood-charcoal / warm ash paper with dithered header soot and pane-harmonized composer.
const HEAD_BURN_DARK = sootHeader("burn-head-dark-v3", [12, 1, 1], [255, 178, 102]);
const HEAD_BURN_LIGHT = sootHeader("burn-head-light-v3", [26, 5, 3], [255, 198, 136]);
const ASH_DARK = matteTooth("burn-ash-dark", 180, [0, 0, 0], 0.14, 307);
const ASH_LIGHT = matteTooth("burn-ash-light", 180, [110, 26, 16], 0.045, 311);

const burn = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light}, ${dark} { ${MUTED} --z3-on-band: #fff8ee; --contrast-message-foreground: #fff6ec; --message-surface: var(--z3-band); }`,
    `${dark} { --workspace-titlebar-scroll-fade-height: 0.625rem; --z3-hot: oklch(from var(--z3-raw) clamp(0.49, l + 0.04, 0.57) 0.185 min(h, 42)); --z3-spark: var(--z3-hot); --z3-frame-color: var(--z3-hot); --z3-band: oklch(from var(--z3-raw) 0.25 0.115 min(h, 38)); --z3-pane: oklch(from var(--z3-raw) 0.145 0.064 h); --code-background: oklch(0.085 0.015 28); --z3-well: oklch(0.105 0.022 28); --z3-accent: oklch(from var(--z3-raw) 0.74 0.11 h); --border: oklch(from var(--z3-raw) 0.44 0.13 h / 0.3); background-image: ${ASH_DARK}; background-repeat: repeat; }`,
    `${light} { --z3-hot: oklch(from var(--z3-raw) clamp(0.56, l + 0.1, 0.68) 0.21 min(h, 42)); --z3-spark: var(--z3-hot); --z3-band: oklch(from var(--z3-raw) clamp(0.41, l, 0.45) 0.18 min(h, 38)); --z3-frame-color: var(--z3-band); --z3-pane: oklch(from var(--z3-raw) 0.956 0.015 48); --foreground: #1a0402; --z3-paper: #fdf6f0; --z3-well: #fffbf7; --code-background: #fffbf7; --z3-accent: oklch(0.42 0.16 28); --border: rgb(26 4 2 / 0.16); background-image: ${ASH_LIGHT}; background-repeat: repeat; }`,
    `${dark} [data-slot="composer-shell"] { --chat-composer-glass-surface: oklch(from var(--z3-pane) calc(l + 0.024) calc(c * 0.85) h); --chat-composer-outline: color-mix(in oklab, var(--z3-hot) 32%, var(--z3-pane)); }`,
    `${light} [data-slot="composer-shell"] { --chat-composer-glass-surface: var(--z3-paper); --chat-composer-outline: color-mix(in oklab, var(--z3-band) 24%, rgb(26 4 2 / 0.14)); }`,
    `${root}.dark [data-z3-cell][data-focused] [data-chat-header] { background-image: ${HEAD_BURN_DARK}; background-position: 0 100%; background-repeat: repeat-x; }`,
    `${root}:not(.dark) [data-z3-cell][data-focused] [data-chat-header] { background-image: ${HEAD_BURN_LIGHT}; background-position: 0 100%; background-repeat: repeat-x; }`,
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 2px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--foreground) 12%, transparent); box-shadow: inset 0 -1.5px 0 #b81d13; }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(196 52 28 / 0.16); box-shadow: inset 0 -1.5px 0 #c94626; }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #b81d13; color: #fff6ec; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #a8331a; color: #fff3e8; }`,
  ].join(" ");
};

// Alpine void/frost with a split vermilion-to-ice header rule and chipped angular tabs.
const GLACIER_GRAIN = matteTooth("kida-grain", 160, [220, 236, 248], 0.022, 331);

const glitch = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.115 min(c * 0.22, 0.014) h); --z3-band: #09111a; --z3-on-band: #e6eff7; --z3-split-a: #ba362b; --z3-split-b: #6f9fc4; background-image: ${GLACIER_GRAIN}; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.955 min(c * 0.22, 0.02) h); --z3-band: #bfd1e2; --z3-on-band: #0c1721; --z3-split-a: #cc3024; --z3-split-b: #2b699c; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to right, var(--z3-split-a) 64px, var(--z3-split-b) 64px); background-size: 100% 2px; background-position: 0 100%; background-repeat: no-repeat; }`,
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 2px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { border-radius: 0; clip-path: polygon(0 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%); background-color: color-mix(in oklab, var(--foreground) 12%, transparent); box-shadow: inset 0 -1.5px 0 #cc3024; }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(111 159 196 / 0.14); box-shadow: inset 0 -1.5px 0 #ba362b; }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
  ].join(" ");
};

// Warm chalk/obsidian plaster wall with painted crimson tab accents and spine tokens.
const STUCCO_LIGHT = matteTooth("mural-stucco-light", 180, [56, 36, 34], 0.032, 347);
const STUCCO_DARK = matteTooth("mural-stucco-dark", 180, [242, 224, 218], 0.026, 349);

const mural = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light} { --z3-pane: color-mix(in oklab, var(--z3-raw) 6%, #faf4ee); --foreground: #161113; --z3-mural-red: #bf2922; --z3-wall-hair: #181214; --message-surface: #a8241d; --contrast-message-foreground: #fff8f6; --z3-band: #ffffff; --z3-on-band: #161113; --z3-edge: rgb(22 17 19 / 0.34); --z3-frame: color-mix(in oklab, #161113 36%, var(--z3-pane)); --z3-spark: var(--z3-mural-red); --z3-accent: #9e1f19; --border: rgb(22 17 19 / 0.15); background-image: ${STUCCO_LIGHT}; }`,
    `${dark} { --z3-pane: color-mix(in oklab, var(--z3-raw) 9%, #0e090b); --code-background: color-mix(in oklab, var(--z3-pane), black 36%); --z3-mural-red: #8e2420; --z3-wall-hair: #6c605c; --message-surface: #5c1915; --contrast-message-foreground: #f6eeea; --z3-band: #1b0e13; --z3-on-band: #f4ebe7; --z3-edge: rgb(242 224 220 / 0.24); --z3-frame: color-mix(in oklab, #d8c6c2 38%, var(--z3-pane)); --z3-spark: #ba3b34; --z3-accent: #e0918a; --border: rgb(242 224 220 / 0.12); background-image: ${STUCCO_DARK}; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, color-mix(in oklab, var(--z3-mural-red) 55%, transparent) 1.5px, transparent 1.5px); }`,
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-edge); }`,
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 2px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--foreground) 8%, transparent); box-shadow: inset 3px 0 0 #bf2922; }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(142 36 32 / 0.22); box-shadow: inset 3px 0 0 #9e2924; }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #bf2922; color: #fff8f6; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #8a221d; color: #f6eeea; }`,
  ].join(" ");
};

// Oceanic navy & sea-chart parchment with dotted inactive seams and a 2px brass horizon bar.
const dotted = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${root} { --z3-gold: #d6b268; --z3-gold-line: #b6892e; } ${root}.dark { --z3-gold: #bd9a54; --z3-gold-line: #c4a056; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) calc(0.108 + l * 0.03) 0.044 254); --z3-band: oklch(from var(--z3-pane) calc(l + 0.034) calc(c + 0.008) h); --z3-on-band: #e6edf8; --z3-spark: var(--z3-gold); --z3-chart-line: oklch(0.56 0.06 250); --z3-vivid: var(--z3-chart-line); --code-background: color-mix(in oklab, var(--z3-pane), black 42%); background-image: ${FILM}; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) calc(0.905 + l * 0.03) 0.032 255); --z3-band: #efe0bc; --z3-on-band: #111c30; --z3-spark: #182847; --z3-chart-line: #284578; --z3-vivid: var(--z3-chart-line); --message-action-foreground: #e9d3a4; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-gold-line) 2px, transparent 2px); }`,
    `${root} { --z3-dots: color-mix(in oklab, var(--foreground) 40%, transparent); } ${root}.dark { --z3-dots: rgb(184 204 232 / 0.38); }`,
    `${root} [data-z3-split] [data-z3-cell]:not([data-focused])::before { background-image: radial-gradient(circle, var(--z3-dots) 0 0.55px, transparent 0.9px), radial-gradient(circle, var(--z3-dots) 0 0.55px, transparent 0.9px); background-size: calc(var(--z3-inner-left, 0) * 1px) 4px, 4px calc(var(--z3-inner-top, 0) * 1px); background-position: 0 0, 0 0; background-repeat: repeat-y, repeat-x; }`,
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 3px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--foreground) 8%, transparent); background-image: radial-gradient(circle, var(--z3-dots) 0 0.65px, transparent 0.95px); background-size: 4px 2px; background-position: 0 1px; background-repeat: repeat-x; box-shadow: inset 0 -2px 0 var(--z3-gold-line); }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-gold); color: #111c30; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-gold); color: #0b162b; }`,
  ].join(" ");
};

// Pure 0-chroma silver-gelatin B&W with tangerine-orange graphic accents.
const SILVER_LIGHT = matteTooth("print-silver-light", 180, [0, 0, 0], 0.036, 367);
const SILVER_DARK = matteTooth("print-silver-dark", 180, [255, 255, 255], 0.044, 373);
const BRUSH_DARK = matteTooth("print-brush-dark", 120, [255, 255, 255], 0.035, 379, 8);

const print = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${root} { --z3-note: #ed7739; } ${root}.dark { --z3-note: #c8632d; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) calc(0.925 + (l - 0.7) * 0.12) 0 0); --foreground: #0e0e11; --z3-ink: #0e0e11; --z3-paper: #ffffff; --z3-spark: var(--z3-note); --z3-accent: oklch(0.45 0.15 44); --message-surface: #ffffff; --border: rgb(14 14 17 / 0.18); --z3-band: #ffffff; --z3-on-band: #0e0e11; --z3-frame: #141418; background-image: ${SILVER_LIGHT}; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) calc(0.145 + (l - 0.7) * 0.055) 0 0); --z3-well: #111114; --code-background: #0b0b0e; --z3-spark: var(--z3-note); --z3-accent: #df8856; --message-surface: #1e1e23; --z3-band: #0c0c0f; --z3-on-band: #f2f2f5; --z3-frame: #9a9aa4; background-image: ${SILVER_DARK}; }`,
    `${root}.dark [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-note) 2.5px, transparent 2.5px), ${BRUSH_DARK}; }`,
    `${root}:not(.dark) [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-note) 2.5px, transparent 2.5px); }`,
    `${root} [data-z3-cell] [data-user-message-bubble] { box-shadow: inset 3px 0 0 var(--z3-note); }`,
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-note); }`,
    `${root} [data-z3-tabs]::before { content: ""; position: absolute; right: 10px; top: 50%; margin-top: -6px; width: 12px; height: 12px; pointer-events: none; background-image: linear-gradient(var(--z3-note), var(--z3-note)); }`,
    `${root} [data-z3-tabs] { padding-inline-end: 2.125rem; }`,
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 1px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--foreground) 11%, transparent); box-shadow: inset 0 -2px 0 var(--z3-note), inset 0 0 0 1px color-mix(in oklab, var(--foreground) 30%, transparent); }`,
    `${root} [data-z3-tab-badge] { border-radius: 1px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-note); color: #0c0c0e; }`,
  ].join(" ");
};

// Jewel-toned nocturnal velvet press with twilight-plum header and crimson stamp rule.
const SPECKS_DARK = analogDust("clip-specks-dark", [244, 240, 234], 0.13, 48, 401);
const SPECKS_LIGHT = matteTooth("clip-paper-light", 180, [42, 34, 48], 0.032, 409);

const clipping = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${root} { --z3-stamp: #c43862; --z3-plum: #3e2861; } ${root}.dark { --z3-stamp: #b8426a; --z3-plum: #7d5ea6; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.14 min(c * 0.72, 0.056) h); --z3-spark: #c64b74; --message-surface: oklch(from var(--z3-raw) 0.23 min(c * 0.78, 0.068) h); --z3-band: #1a132c; --z3-on-band: #f0ebe2; --code-background: color-mix(in oklab, var(--z3-pane), black 46%); background-image: ${SPECKS_DARK}; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.935 min(c * 0.16, 0.02) h); --z3-spark: var(--z3-stamp); --message-surface: oklch(from var(--z3-raw) 0.84 min(c * 0.85, 0.05) h); --z3-band: #26203d; --z3-on-band: #f6f4fa; background-image: ${SPECKS_LIGHT}; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-stamp) 2px, transparent 2px); }`,
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 4px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--z3-plum) 18%, transparent); box-shadow: inset 0 -1.5px 0 var(--z3-stamp); }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-plum); color: #f6f4fa; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #634889; color: #f6f2fa; }`,
  ].join(" ");
};

// Sun-bleached archival teal with sparse 16mm dust and archival mount tokens.
const BOARDS_DUST_DARK = analogDust("boards-dust-dark", [214, 236, 232], 0.12, 36, 431);
const BOARDS_DUST_LIGHT = analogDust("boards-dust-light", [255, 252, 244], 0.22, 40, 439);
const BOARDS_GRAIN_LIGHT = matteTooth("boards-grain-light", 160, [8, 46, 44], 0.032, 443);

const faded = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.15 min(c * 0.45, 0.034) h); --z3-band: oklch(from var(--z3-pane) calc(l + 0.032) c h); --z3-on-band: #e2f2f0; --z3-print: color-mix(in oklab, #b6ccc6 62%, var(--z3-pane)); --code-background: color-mix(in oklab, var(--z3-pane), black 45%); background-image: ${BOARDS_DUST_DARK}, ${FILM}, linear-gradient(oklch(from var(--z3-raw) 0.105 min(c * 0.35, 0.026) h), transparent); background-size: auto, auto, 100% 9rem; background-repeat: repeat, repeat, no-repeat; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.875 min(c * 0.56, 0.05) h); --z3-well: color-mix(in oklab, var(--z3-pane), #fcfcf8 66%); --code-background: var(--z3-well); --foreground: #072220; --z3-band: oklch(from var(--z3-pane) calc(l + 0.045) calc(c * 0.65) h); --z3-on-band: #072220; --z3-print: color-mix(in oklab, #1b5c58 76%, var(--z3-pane)); --message-surface: oklch(from var(--z3-raw) 0.96 min(c * 0.25, 0.022) h); background-image: ${BOARDS_DUST_LIGHT}, ${BOARDS_GRAIN_LIGHT}, linear-gradient(transparent, rgb(248 240 222 / 0.56)); background-size: auto, auto, 100% 13rem; background-position: 0 0, 0 0, 0 100%; background-repeat: repeat, repeat, no-repeat; }`,
    `${root}:not(.dark):not([data-z3-mode]) [data-z3-split] [data-z3-cell]:not([data-focused])::before { --z3-veil: 28%; --z3-veil-color: oklch(from var(--background) calc(l - 0.14) calc(c * 0.65) h); }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, color-mix(in oklab, var(--foreground) 14%, transparent) 1px, transparent 1px); }`,
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 4px; }`,
    `${root}:not(.dark) [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(250 246 234 / 0.56); box-shadow: inset 0 0 0 1.5px rgb(27 92 88 / 0.55); }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(118 180 176 / 0.13); box-shadow: inset 0 0 0 1.5px rgb(182 204 198 / 0.48); }`,
    `${root} [data-z3-tab-badge] { border-radius: 3px; }`,
  ].join(" ");
};

// Roasted espresso & studio linen gouache washes with a 4px dry-brush header stroke.
const PAPER_LIGHT = matteTooth("gouache-paper-light", 160, [68, 56, 36], 0.03, 461);
const PAPER_DARK = matteTooth("gouache-paper-dark", 160, [242, 234, 214], 0.024, 467);

const gouache = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light} { --z3-pane: color-mix(in oklab, var(--z3-raw) 25%, #f5f1e6); --message-surface: oklch(from var(--z3-raw) 0.84 min(c * 1.05, 0.1) h); --contrast-message-foreground: #17180f; --z3-band: #fcfaf4; --z3-on-band: #17180f; --z3-paint: oklch(from var(--z3-raw) 0.54 min(c * 1.25, 0.15) h); --z3-paint-frame: oklch(from var(--z3-raw) 0.43 min(c * 1.25, 0.14) h); background-image: ${PAPER_LIGHT}; }`,
    `${dark} { --z3-pane: oklch(from color-mix(in oklab, var(--z3-raw) 18%, #140f08) 0.145 min(c * 1.0, 0.038) h); --code-background: color-mix(in oklab, var(--z3-pane), #060402 42%); --z3-well: color-mix(in oklab, var(--z3-pane), #f2e8cf 6%); --message-surface: oklch(from var(--z3-raw) 0.24 min(c * 0.72, 0.064) h); --contrast-message-foreground: #f2ece0; --z3-band: oklch(from color-mix(in oklab, var(--z3-pane), #b8a47c 14%) 0.185 c h); --z3-on-band: #f2ece0; --z3-paint: oklch(from var(--z3-raw) 0.55 min(c * 1.05, 0.12) h); --z3-paint-frame: oklch(from var(--z3-raw) 0.56 min(c * 1.0, 0.11) h); background-image: ${PAPER_DARK}; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 4px; pointer-events: none; background-color: var(--z3-paint); -webkit-mask-image: ${DRY_BRUSH}; mask-image: ${DRY_BRUSH}; -webkit-mask-size: 420px 4px; mask-size: 420px 4px; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; }`,
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 5px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--foreground) 8%, transparent); box-shadow: inset 0 -2px 0 oklch(from var(--z3-raw, #8aa83a) 0.54 min(c * 1.2, 0.14) h); }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { box-shadow: inset 0 -2px 0 oklch(from var(--z3-raw, #a79ec8) 0.58 min(c * 1.05, 0.12) h); }`,
    `${root} [data-z3-tab-badge] { border-radius: 4px; }`,
    `${root}:not(.dark) [data-z3-tab-group][data-active-tab] [data-z3-tab-badge][data-z3-hue] { background-color: oklch(from var(--z3-raw) 0.44 min(c * 1.25, 0.15) h); color: #faf9f4; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge][data-z3-hue] { background-color: oklch(from var(--z3-raw) 0.64 min(c * 1.05, 0.12) h); color: #12100b; }`,
  ].join(" ");
};

// Blunt flat poster with zero shadows, solid bar, and condensed lowercase tabs.
const poster = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    `${light}, ${dark} { ${MUTED} --workspace-titlebar-scroll-fade-height: 0px; --contrast-border: var(--border); }`,
    `${root} [data-z3-cell] .messages-timeline-scroll { padding-top: 0.625rem; }`,
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light} { --z3-pane: var(--z3-raw); --foreground: #070a00; --z3-ink: #070a00; --z3-paper: #f6fbe8; --z3-well: oklch(from var(--z3-raw) 0.955 0.045 h); --code-background: #fafdf2; --z3-accent: #182500; --z3-spark: #070a00; --z3-vivid: #070a00; --z3-band: #070a00; --z3-on-band: #a2df34; --message-surface: #070a00; --contrast-message-foreground: #f6fbe8; --z3-edge: #070a00; --border: rgb(7 10 0 / 0.22); --error-foreground: oklch(0.28 0.13 25); --destructive-foreground: var(--error-foreground); --warning-foreground: oklch(0.36 0.09 60); --success-foreground: oklch(0.36 0.1 145); }`,
    `${dark} { --z3-pane: #050701; --z3-paper: #0c1105; --code-background: #0a0e04; --z3-well: #0d1206; --z3-band: oklch(from var(--z3-raw) 0.65 0.175 h); --z3-on-band: #070a00; --message-surface: var(--z3-band); --contrast-message-foreground: #070a00; --z3-edge: color-mix(in oklab, var(--z3-raw) 52%, black); --z3-accent: oklch(from var(--z3-raw) 0.76 0.175 h); --z3-spark: var(--z3-band); --z3-vivid: var(--z3-band); --border: color-mix(in oklab, var(--z3-raw) 22%, transparent); --error-foreground: oklch(0.82 0.11 22); --destructive-foreground: var(--error-foreground); }`,
    `${root} { --z3-composer-drop: 0px; --z3-composer-drop-x: 0px; }`,
    `${light} [data-chat-composer-surface], ${dark} [data-chat-composer-surface] { background-color: var(--z3-paper); }`,
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-edge); }`,
    `${root} :is(.dropdown-glass, .dialog-glass) { --glass-opacity: 100%; border-color: var(--foreground); }`,
    `${root}:not(.dark) { --z3-inactive-sat: 1; }`,
    `${root}:not(.dark):not([data-z3-mode]) [data-z3-split] [data-z3-cell]:not([data-focused])::before { --z3-veil: 34%; --z3-veil-color: #dfeec0; }`,
    `${root}:not(.dark) [data-app-sidebar] [data-sidebar="sidebar"] { box-shadow: inset -1px 0 0 rgb(7 10 0 / 0.85); }`,
    `${root} [data-z3-tabs], ${root} [data-z3-tabs] button, ${root} [data-z3-tab-group] > div > button { font-family: "Arial Narrow", Arial, ui-sans-serif, sans-serif; letter-spacing: -0.02em; text-transform: lowercase; }`,
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 2px; }`,
    `${root}:not(.dark) [data-z3-tabs] [data-active-tab="true"] { background-color: #070a00; color: #a2df34; --contrast-foreground: #a2df34; --contrast-muted-foreground: #8ace00; }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { background-color: #6ea400; color: #060800; --contrast-foreground: #060800; --contrast-muted-foreground: #142000; }`,
    `${root} [data-z3-tabs]::after { background: rgb(7 10 0 / 0.85); }`,
    `${root}.dark [data-z3-tabs]::after { background: rgb(138 206 0 / 0.35); }`,
    `${root} [data-z3-tab-badge] { border-radius: 0; font-family: "Arial Narrow", Arial, ui-sans-serif, sans-serif; }`,
  ].join(" ");
};

// Iridescent twilight glass under film grain with single-line glass dividers and two-tone rim tokens.
const DREAM_GRAIN = matteTooth("dream-grain", 160, [255, 255, 255], 0.045, 487);

const dream = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    `${light} { --z3-tint: 12%; --z3-glow: oklch(from var(--z3-pop) 0.91 min(c * 0.8, 0.05) h); --z3-band-mark: var(--z3-accent); --z3-rim-tl: color-mix(in oklab, #564a92 66%, var(--z3-pane)); --z3-rim-br: color-mix(in oklab, #a86454 62%, var(--z3-pane)); }`,
    `${dark} { --z3-tint: 10%; --z3-glow: oklch(from var(--z3-pop) 0.21 min(c * 0.8, 0.072) h); --z3-band-mark: var(--z3-accent); --z3-rim-tl: color-mix(in oklab, #b6a4de 62%, var(--z3-pane)); --z3-rim-br: color-mix(in oklab, #d29262 58%, var(--z3-pane)); --z3-well: color-mix(in oklab, var(--z3-pane), var(--foreground) 9%); --code-background: color-mix(in oklab, var(--z3-pane), black 26%); }`,
    `${light}, ${dark} { --z3-frame-up-fill: color-mix(in oklab, var(--z3-glow) 44%, var(--z3-pane)); --message-surface: color-mix(in oklab, var(--z3-pop) 18%, color-mix(in oklab, var(--z3-pane) 76%, transparent)); background-image: ${DREAM_GRAIN}, radial-gradient(140% 115% at 50% 0%, color-mix(in oklab, var(--z3-glow) 44%, transparent), transparent 76%); background-size: 160px 160px, 100% 54%; background-repeat: repeat, no-repeat; }`,
    `${root}.dark [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to right, transparent, rgb(186 172 224 / 0.34) 18%, rgb(212 154 114 / 0.3) 82%, transparent); background-size: 100% 1px; background-position: 0 100%; background-repeat: no-repeat; }`,
    `${root}:not(.dark) [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to right, transparent, rgb(86 74 146 / 0.36) 18%, rgb(176 112 96 / 0.3) 82%, transparent); background-size: 100% 1px; background-position: 0 100%; background-repeat: no-repeat; }`,
    `${root} { --z3-line: rgb(86 74 146 / 0.16); } ${root}.dark { --z3-line: rgb(255 255 255 / 0.1); }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(142 132 208 / 0.14); box-shadow: inset 1px 1px 0 rgb(255 255 255 / 0.72), inset -1px -1px 0 rgb(72 64 128 / 0.24); }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(146 138 196 / 0.14); box-shadow: inset 1px 1px 0 rgb(186 172 224 / 0.42), inset -1px -1px 0 rgb(212 154 114 / 0.34); }`,
    `${root} [data-z3-tab-badge] { border-radius: 9999px; }`,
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
