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

/**
 * Short, abrupt, intricate 2x stochastic soot edge (768 CSS px seamless tile): gentle organic
 * horizon, shallow etched crest pores, lattice-free multi-scale halftone, short wisps, and
 * smoothly tapered ember pinpoints right along the broken edge.
 */
const sootEdge = (
  name: string,
  {
    sootRgb,
    emberRgb,
    sparkRgb,
    emberChance,
    sparkRatio,
  }: {
    readonly sootRgb: readonly [number, number, number];
    readonly emberRgb: readonly [number, number, number];
    readonly sparkRgb: readonly [number, number, number];
    readonly emberChance: number;
    readonly sparkRatio: number;
  },
) =>
  texture(name, 768, 92, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const data = img.data;
    const yBase = 32; // 16 CSS px breakup zone above the 76 CSS px solid foot

    const put = (x: number, y: number, rgb: readonly [number, number, number], alpha: number) => {
      if (y < 0 || y >= h || alpha <= 0) return;
      const wx = ((x % w) + w) % w;
      const idx = (y * w + wx) * 4;
      const a = Math.min(255, Math.round(alpha * 255));
      if (a <= data[idx + 3]!) return;
      data[idx] = rgb[0];
      data[idx + 1] = rgb[1];
      data[idx + 2] = rgb[2];
      data[idx + 3] = a;
    };

    // Asymmetric wide periodic contour (no visible wallpaper repeat on wide panes).
    const contour = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      const t = (x / w) * Math.PI * 2;
      contour[x] =
        yBase +
        Math.sin(t + 0.3) * 2.1 +
        Math.sin(t * 3 - 1.1) * 1.4 +
        Math.sin(t * 7 + 2.2) * 1.0 +
        Math.sin(t * 13 - 0.8) * 0.6 +
        Math.sin(t * 29 + 1.5) * 0.35;
    }

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const edge = contour[x]!;
        const above = edge - y;

        // Solid charred foot below the shallow 4 dpx etched rim
        if (above <= -4) {
          put(x, y, sootRgb, 1);
          continue;
        }

        const patchCoarse = valueNoiseX(x / 20, y / 12, Math.round(w / 20) || 1, 11);
        const patchFine = valueNoiseX(x / 5, y / 5, Math.round(w / 5) || 1, 29);
        const tuft = (patchCoarse * 0.65 + patchFine * 0.35 - 0.5) * 5.5;
        const patchAmp = Math.max(0, (patchCoarse - 0.42) / 0.58);

        // Shallow etched micro-pores right at the solid edge (0..4 dpx)
        if (above <= 0) {
          const depth = -above;
          const poreChance = Math.pow(1 - depth / 4, 2.2) * 0.44 * (0.6 + patchFine * 0.6);
          if (stippleNoise(x, y, 83) > poreChance) {
            put(x, y, sootRgb, 1);
          } else if (depth < 2.5 && hash2(x, y, 71) < emberChance * patchAmp * 0.45) {
            const hot = hash2(x, y, 73) < sparkRatio;
            put(x, y, hot ? sparkRgb : emberRgb, hot ? 0.92 : 0.78);
          }
          continue;
        }

        // Tight, abrupt 18 dpx (~9 CSS px) intricate multi-scale stipple transition
        const eff = above - tuft * 0.55;
        if (eff < 20) {
          const norm = Math.max(0, eff / 18);
          const density = Math.pow(Math.max(0, 1 - norm), 2.5);

          // 1) Fine clustered halftone micro-clumps in the lowest 10 dpx
          const cx = Math.floor(x / 3);
          const cy = Math.floor(y / 3);
          const jx = (hash2(cx, cy, 41) - 0.5) * 1.4;
          const jy = (hash2(cx, cy, 43) - 0.5) * 1.4;
          const dx = x - (cx * 3 + 1.5 + jx);
          const dy = y - (cy * 3 + 1.5 + jy);
          const dist2 = dx * dx + dy * dy;
          const clusterR = density * 1.38 * (0.65 + patchFine * 0.65);

          // 2) Lattice-free 1 dpx pinpoint stipple
          const fineHit = stippleNoise(x, y, 89) < density * (0.86 + patchCoarse * 0.3);

          // 3) Short singed-fiber wisps rising 3..9 dpx off crests
          const colSeed = hash2(x, 0, 53);
          const wisp =
            colSeed > 0.92 &&
            above < 9 * (0.45 + patchCoarse * 0.7) &&
            hash2(x, y, 59) < 0.72 * (1 - above / 10);

          if ((norm < 0.55 && dist2 < clusterR * clusterR) || fineHit || wisp) {
            // Smoothly tapered ember pinpoints hugging only the lowest 4.5 dpx of the crest
            if (above > 0.4 && above < 4.5 && patchAmp > 0) {
              const emberProb = emberChance * patchAmp * (1 - above / 4.8);
              if (hash2(x, y, 67) < emberProb) {
                const hot = hash2(x, y, 79) < sparkRatio;
                put(x, y, hot ? sparkRgb : emberRgb, hot ? 0.96 : 0.85);
                continue;
              }
            }
            const alpha = norm < 0.25 ? 0.96 : Math.max(0.45, 0.94 - norm * 0.44);
            put(x, y, sootRgb, alpha);
          }
        }
      }
    }

    // Tight sparse stray ash pinpricks (6..16 dpx = 3..8 CSS px above crest)
    for (let i = 0; i < 72; i++) {
      const sx = Math.floor(hash2(i, 1, 97) * w);
      const lift = 6 + Math.floor(Math.pow(hash2(i, 2, 101), 1.4) * 10);
      const sy = Math.floor(contour[sx]! - lift);
      const isEmber = hash2(i, 3, 103) < emberChance * 0.25;
      put(sx, sy, isEmber ? emberRgb : sootRgb, isEmber ? 0.72 : 0.42 + hash2(i, 4, 107) * 0.35);
    }

    ctx.putImageData(img, 0, 0);
  });

/** Tight 2x charred micro-stipple & sparse embers hugging the bottom 5px of the burn header. */
const sootHeader = (
  name: string,
  sootRgb: readonly [number, number, number],
  sparkRgb: readonly [number, number, number],
) =>
  texture(name, 512, 6, (ctx, w, h) => {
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
      const tooth = 2.2 + Math.sin(t * 7 + 0.8) * 1.1 + Math.sin(t * 19 - 0.5) * 0.7;
      for (let y = 0; y < h; y++) {
        const fromBottom = h - 1 - y;
        if (fromBottom < tooth) {
          const density = Math.pow(1 - fromBottom / (tooth + 2), 1.6);
          if (stippleNoise(x, y, 127) < density * 0.88) {
            const isSpark = fromBottom >= 1 && hash2(x, y, 131) < 0.04;
            set(x, y, isSpark ? sparkRgb : sootRgb, isSpark ? 0.94 : 0.78);
          }
        } else if (fromBottom < tooth + 3 && hash2(x, y, 137) < 0.02) {
          set(x, y, hash2(x, y, 139) < 0.4 ? sparkRgb : sootRgb, 0.7);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  });

/**
 * 2x alpha mask for a fractured boundary break (`phoenix`): crisp 1-1.5px gritty dots replacing
 * the erased 1px border with clear gaps and fanning outward into the neighbor.
 */
const sootBreakMask = (name: string, dir: "left" | "right" | "up" | "down") => {
  const horiz = dir === "left" || dir === "right";
  const cssW = horiz ? 9 : 28;
  const cssH = horiz ? 28 : 9;
  return texture(name, cssW, cssH, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const data = img.data;
    const put = (x: number, y: number, alpha: number) => {
      if (x < 0 || x >= w || y < 0 || y >= h) return;
      // Never write pixels inside the focused pane past the 1px border line.
      if (
        (dir === "left" && x > w - 3) ||
        (dir === "right" && x < 2) ||
        (dir === "up" && y > h - 3) ||
        (dir === "down" && y < 2)
      ) {
        return;
      }
      const idx = (y * w + x) * 4;
      const a = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
      if (a <= data[idx + 3]!) return;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = a;
    };
    const dot = (outDpx: number, alongDpx: number, sz: number, alpha = 1) => {
      const cx =
        dir === "left"
          ? w - 3 - outDpx
          : dir === "right"
            ? 2 + outDpx
            : Math.round(w / 2 + alongDpx);
      const cy =
        dir === "up" ? h - 3 - outDpx : dir === "down" ? 2 + outDpx : Math.round(h / 2 + alongDpx);
      const r0 = -Math.floor((sz - 1) / 2);
      const r1 = r0 + sz - 1;
      for (let dy = r0; dy <= r1; dy++) {
        for (let dx = r0; dx <= r1; dx++) {
          if (sz >= 3 && Math.abs(dx) === 1 && Math.abs(dy) === 1) continue;
          put(cx + dx, cy + dy, alpha);
        }
      }
    };

    // 1) Frayed chips right at both ends of the 20px border break so the line visibly fractures.
    for (const [o, a, s] of [
      [0, -21, 2],
      [1, -17, 2],
      [0, -14, 2],
      [0, 21, 2],
      [1, 17, 2],
      [0, 14, 2],
    ] as const) {
      dot(o, a, s, 1);
    }

    // 2) Broken-line dots spaced cleanly along the erased seam with generous open gaps between them.
    for (const [o, a, s] of [
      [1, -9, 2],
      [0, -4, 2],
      [2, 0, 2],
      [1, 5, 2],
      [0, 10, 2],
    ] as const) {
      dot(o, a, s, 1);
    }

    // 3) Mid-burst gritty dot scatter drifting outward (2-4.5px into neighbor).
    for (const [o, a, s, al] of [
      [4, -12, 2, 0.95],
      [5, -7, 2, 1],
      [4, -2, 3, 1],
      [6, 2, 2, 1],
      [5, 7, 2, 1],
      [4, 11, 2, 0.92],
      [7, -5, 2, 0.95],
      [8, -1, 2, 1],
      [8, 4, 2, 0.95],
      [7, 9, 2, 0.9],
    ] as const) {
      dot(o, a, s, al);
    }

    // 4) Crisp outer ember-speck trail (5-6.5px outward).
    for (const [o, a, s, al] of [
      [10, -9, 1, 0.9],
      [11, -4, 2, 0.92],
      [12, 0, 2, 0.95],
      [10, 2, 2, 0.92],
      [11, 6, 2, 0.88],
      [13, -2, 1, 0.86],
      [14, 3, 1, 0.84],
      [10, 12, 1, 0.85],
    ] as const) {
      dot(o, a, s, al);
    }

    ctx.putImageData(img, 0, 0);
  });
};

/** 2x alpha mask for an organic dry-brushed gouache arch (`louie`) spanning a broken 1px frame. */
const gouacheDabMask = (name: string, dir: "left" | "right" | "up" | "down") => {
  const horiz = dir === "left" || dir === "right";
  const cssW = horiz ? 7 : 22;
  const cssH = horiz ? 22 : 7;
  return texture(name, cssW, cssH, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    const data = img.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const outDpx =
          dir === "left" ? w - 3 - x : dir === "right" ? x - 2 : dir === "up" ? h - 3 - y : y - 2;
        if (outDpx < 0) continue;
        const along = horiz ? (y / (h - 1)) * 2 - 1 : (x / (w - 1)) * 2 - 1;
        const av = Math.abs(along);
        if (av > 0.88) continue;

        // Smooth hand-painted arch crest peaking ~5px (10 dpx) outward and tapering back into the 1px line.
        const t = av / 0.86;
        const crest = t >= 1 ? 0 : 9.8 * Math.pow(1 - t * t, 0.72);
        const thickness = 2.6 + (1 - Math.min(1, t)) * 1.1;
        const dist = crest - outDpx;
        if (dist < -1.2 || dist > thickness) continue;

        // Dry-brush bristle texture along the outer rim and tapered tips.
        const bristle = hash2(horiz ? y : x, Math.floor(outDpx / 2), 419);
        let alpha = 1;
        if (dist < 0) {
          alpha = bristle > 0.38 - dist * 0.4 ? 0.86 : 0;
        } else if (dist > thickness - 0.9) {
          alpha = bristle > 0.42 ? 0.88 : 0.28;
        }
        if (av > 0.72) alpha *= Math.max(0, 1 - (av - 0.72) / 0.16);
        if (alpha <= 0.15) continue;

        const idx = (y * w + x) * 4;
        data[idx] = 255;
        data[idx + 1] = 255;
        data[idx + 2] = 255;
        data[idx + 3] = Math.min(255, Math.round(alpha * 255));
      }
    }
    ctx.putImageData(img, 0, 0);
  });
};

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

/** The focused pane's frame in a split. */
const frame = (root: string, line: string) =>
  `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-hue-line: ${line}; }`;

/** Split-only inverted title bar text (for `flat`). */
const onBandSplit = (theme: string) =>
  `${theme} [data-z3-split] [data-z3-cell][data-focused] :is([data-chat-header], [data-workspace-titlebar-controls]:not(:has(> [aria-hidden="false"])), [data-z3-artifact]) { color: var(--z3-on-band); --z3-band-mark: currentcolor; --contrast-foreground: var(--z3-on-band); --contrast-toolbar-foreground: var(--z3-on-band); --contrast-muted-foreground: color-mix(in oklab, var(--z3-on-band) 80%, var(--z3-band)); --contrast-secondary-label: var(--contrast-muted-foreground); --contrast-icon-muted: var(--contrast-muted-foreground); }`;

/** Text on the focused title bar (split or lone), and the buttons over it. */
const onBand = (theme: string) =>
  `${theme} [data-z3-cell][data-z3-hue][data-focused] :is([data-chat-header], [data-workspace-titlebar-controls]:not(:has(> [aria-hidden="false"])), [data-z3-artifact]) { color: var(--z3-on-band); --z3-band-mark: currentcolor; --contrast-foreground: var(--z3-on-band); --contrast-toolbar-foreground: var(--z3-on-band); --contrast-muted-foreground: color-mix(in oklab, var(--z3-on-band) 82%, var(--z3-band)); --contrast-secondary-label: var(--contrast-muted-foreground); --contrast-icon-muted: var(--contrast-muted-foreground); }`;

// Directional move-hint helper so asymmetric silhouettes mirror cleanly on all four sides.
const sideHints = (
  root: string,
  sides: {
    readonly left: string;
    readonly right: string;
    readonly up: string;
    readonly down: string;
  },
) =>
  [
    `${root} [data-z3-move-hint="left"] { ${sides.left} }`,
    `${root} [data-z3-move-hint="right"] { ${sides.right} }`,
    `${root} [data-z3-move-hint="up"] { ${sides.up} }`,
    `${root} [data-z3-move-hint="down"] { ${sides.down} }`,
  ].join(" ");

// Outer stroke polygon (::before) and inner mitered cutout (::after) for hollow boundary folds.
const sideHintBefore = (
  root: string,
  sides: {
    readonly left: string;
    readonly right: string;
    readonly up: string;
    readonly down: string;
  },
) =>
  [
    `${root} [data-z3-move-hint="left"]::before { ${sides.left} }`,
    `${root} [data-z3-move-hint="right"]::before { ${sides.right} }`,
    `${root} [data-z3-move-hint="up"]::before { ${sides.up} }`,
    `${root} [data-z3-move-hint="down"]::before { ${sides.down} }`,
  ].join(" ");

const sideHintAfter = (
  root: string,
  sides: {
    readonly left: string;
    readonly right: string;
    readonly up: string;
    readonly down: string;
  },
) =>
  [
    `${root} [data-z3-move-hint="left"]::after { ${sides.left} }`,
    `${root} [data-z3-move-hint="right"]::after { ${sides.right} }`,
    `${root} [data-z3-move-hint="up"]::after { ${sides.up} }`,
    `${root} [data-z3-move-hint="down"]::after { ${sides.down} }`,
  ].join(" ");

// Muted text a few steps under the pane's own text color, for grounds far from the canvas. The
// contrast colors are set as well: index.css computes them once, on the root.
const MUTED = `--z3-muted: color-mix(in oklab, var(--foreground) 82%, var(--z3-pane)); --muted-foreground: var(--z3-muted); --contrast-muted-foreground: var(--z3-muted); --contrast-placeholder: var(--z3-muted); --contrast-secondary-label: var(--z3-muted); --contrast-icon-muted: var(--z3-muted);`;

/**
 * Chips and links in a user message take its text color. themePalette.ts sets the chip color only
 * for a theme whose own message colors are inverted; markdown file chips skip it.
 */
const ownMessageInk = ({ light, dark }: Scope) =>
  `${light}, ${dark} { --context-chip-message: var(--contrast-message-foreground); } ${light} [data-user-message-bubble], ${dark} [data-user-message-bubble] { --context-chip-message-ink: var(--contrast-message-foreground); --info-foreground: var(--contrast-message-foreground); --contrast-muted-foreground: color-mix(in oklab, var(--contrast-message-foreground) 93%, var(--message-surface)); } ${dark} [data-chat-composer-surface] { --context-chip-message-ink: var(--contrast-foreground); }`;

// Full-color grounds and sharp, opaque surfaces: the prompt box sits on paper (light) or a step off
// the ground (dark) with an ink edge, popups are opaque, shadows are ink and fall down and right.
// The focused title bar, user messages and the active tab are inverted. (Settled — kept as is.)
const flat = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    `${light}, ${dark} { ${MUTED} }`,
    ownMessageInk(scope),
    // No fades: content meets the title bar at a hard edge (the variable also sets the gap above
    // the first message).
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

// Deep red over a short, abrupt, intricate charred stipple edge with a subtle ember rim; warm ash paper in light.
const SOOT_DARK = sootEdge("burn-soot-dark-v2", {
  sootRgb: [4, 1, 1],
  emberRgb: [224, 64, 34],
  sparkRgb: [255, 178, 102],
  emberChance: 0.28,
  sparkRatio: 0.14,
});
const SOOT_LIGHT = sootEdge("burn-soot-light-v2", {
  sootRgb: [28, 9, 7],
  emberRgb: [148, 22, 14],
  sparkRgb: [204, 52, 28],
  emberChance: 0.16,
  sparkRatio: 0.12,
});
const HEAD_BURN_DARK = sootHeader("burn-head-dark-v2", [16, 2, 1], [255, 176, 102]);
const HEAD_BURN_LIGHT = sootHeader("burn-head-light-v2", [28, 6, 4], [255, 198, 136]);
const ASH_DARK = matteTooth("burn-ash-dark", 180, [0, 0, 0], 0.15, 307);
const ASH_LIGHT = matteTooth("burn-ash-light", 180, [110, 26, 16], 0.05, 311);
const SPLAT_MASK = {
  left: sootBreakMask("burn-break-mask-l", "left"),
  right: sootBreakMask("burn-break-mask-r", "right"),
  up: sootBreakMask("burn-break-mask-u", "up"),
  down: sootBreakMask("burn-break-mask-d", "down"),
} as const;

const burn = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light}, ${dark} { ${MUTED} --z3-on-band: #fff8ee; --contrast-message-foreground: #fff6ec; --message-surface: var(--z3-band); }`,
    // Deep nocturnal oxblood-charcoal in dark mode; keep top scroll fade tight over code blocks.
    `${dark} { --workspace-titlebar-scroll-fade-height: 0.625rem; --z3-hot: oklch(from var(--z3-raw) clamp(0.49, l + 0.04, 0.57) 0.185 min(h, 42)); --z3-spark: var(--z3-hot); --z3-band: oklch(from var(--z3-raw) 0.25 0.115 min(h, 38)); --z3-pane: oklch(from var(--z3-raw) 0.145 0.064 h); --code-background: oklch(0.085 0.015 28); --z3-well: oklch(0.105 0.022 28); --z3-accent: oklch(from var(--z3-raw) 0.74 0.11 h); --border: oklch(from var(--z3-raw) 0.44 0.13 h / 0.3); background-image: ${SOOT_DARK}, ${ASH_DARK}; background-position: 0 100%, 0 0; background-repeat: repeat-x, repeat; }`,
    `${light} { --z3-hot: oklch(from var(--z3-raw) clamp(0.56, l + 0.1, 0.68) 0.21 min(h, 42)); --z3-spark: var(--z3-hot); --z3-band: oklch(from var(--z3-raw) clamp(0.41, l, 0.45) 0.18 min(h, 38)); --z3-pane: oklch(from var(--z3-raw) 0.956 0.015 48); --foreground: #1a0402; --z3-paper: #fffaf5; --z3-well: #fffbf7; --code-background: #fffbf7; --z3-accent: oklch(0.42 0.16 28); --border: rgb(26 4 2 / 0.18); background-image: ${SOOT_LIGHT}, ${ASH_LIGHT}; background-position: 0 100%, 0 0; background-repeat: repeat-x, repeat; }`,
    // Inactive panes drop the charred foot cleanly out of sight (zero dirty smudge at the bottom corners).
    `${root} [data-z3-split] [data-z3-cell]:not([data-focused]) { background-position: 0 calc(100% + 110px), 0 0; }`,
    `${light} [data-chat-composer-surface] { background-color: var(--z3-paper); }`,
    `${light} [data-slot="composer-shell"] { --chat-composer-outline: rgb(26 8 6 / 0.26); }`,
    // The sooty foot would take a panel's dark text.
    `${light} [data-workspace-area="panel"] { background-color: var(--z3-pane); }`,
    // Match light frame to the oxblood header so two reds never clash; dark stays rich ember.
    `${root}.dark [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-hue-line: inset 0 0 0 1px var(--z3-hot); }`,
    `${root}:not(.dark) [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-hue-line: inset 0 0 0 1px var(--z3-band); }`,
    `${root}.dark [data-z3-cell][data-focused] [data-chat-header] { background-image: ${HEAD_BURN_DARK}; background-position: 0 100%; background-repeat: repeat-x; }`,
    `${root}:not(.dark) [data-z3-cell][data-focused] [data-chat-header] { background-image: ${HEAD_BURN_LIGHT}; background-position: 0 100%; background-repeat: repeat-x; }`,
    // Fractured boundary break (9x28px): ::before opens an 18px gap in the 1px line, ::after fills it with gritty dots fanning outward.
    `${root} [data-z3-move-hint] { --z3-hint-depth: 9px; --z3-hint-length: 28px; background-color: transparent; border-radius: 0; }`,
    `${root} [data-z3-move-hint]::before { content: ""; position: absolute; background-color: var(--z3-pane); }`,
    `${root} [data-z3-move-hint]::after { content: ""; position: absolute; inset: 0; -webkit-mask-size: 100% 100%; mask-size: 100% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; }`,
    `${root}.dark [data-z3-move-hint]::after { background-color: var(--z3-hot); }`,
    `${root}:not(.dark) [data-z3-move-hint]::after { background-color: var(--z3-band); }`,
    sideHints(root, {
      left: "margin-left: -7px;",
      right: "margin-left: -1px;",
      up: "margin-top: -7px;",
      down: "margin-top: -1px;",
    }),
    sideHintBefore(root, {
      left: "top: 4px; bottom: 4px; left: 7px; width: 2px;",
      right: "top: 4px; bottom: 4px; left: 0; width: 2px;",
      up: "left: 4px; right: 4px; top: 7px; height: 2px; background-color: var(--z3-band);",
      down: "left: 4px; right: 4px; top: 0; height: 2px; background-color: #1c0907;",
    }),
    `${root}.dark [data-z3-move-hint="down"]::before { background-color: #040101; }`,
    sideHintAfter(root, {
      left: `-webkit-mask-image: ${SPLAT_MASK.left}; mask-image: ${SPLAT_MASK.left};`,
      right: `-webkit-mask-image: ${SPLAT_MASK.right}; mask-image: ${SPLAT_MASK.right};`,
      up: `-webkit-mask-image: ${SPLAT_MASK.up}; mask-image: ${SPLAT_MASK.up};`,
      down: `-webkit-mask-image: ${SPLAT_MASK.down}; mask-image: ${SPLAT_MASK.down};`,
    }),
    // Charred angular active tab with an ember bottom rule and matching sharp sidebar badge.
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 2px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--foreground) 12%, transparent); box-shadow: inset 0 -1.5px 0 #b81d13; }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(196 52 28 / 0.16); box-shadow: inset 0 -1.5px 0 #c94626; }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #b81d13; color: #fff6ec; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #a8331a; color: #fff3e8; }`,
  ].join(" ");
};

// Pitch-black alpine void, glacial slate header, bold 2px vermilion corner bracket, and outward chamfered bevel notches.
const GLACIER_GRAIN = matteTooth("kida-grain", 160, [220, 236, 248], 0.022, 331);

const glitch = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.115 min(c * 0.22, 0.014) h); --z3-band: #09111a; --z3-on-band: #e6eff7; --z3-split-a: #ba362b; --z3-split-b: #6f9fc4; background-image: ${GLACIER_GRAIN}; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.955 min(c * 0.22, 0.02) h); --z3-band: #bfd1e2; --z3-on-band: #0c1721; --z3-split-a: #cc3024; --z3-split-b: #2b699c; }`,
    // Crisp 2px split header rule: vermilion over the first 64px, glacial ice across the rest.
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to right, var(--z3-split-a) 64px, var(--z3-split-b) 64px); background-size: 100% 2px; background-position: 0 100%; background-repeat: no-repeat; }`,
    // Draw a bold 2px vermilion L-bracket (64x28px, flush with the 28px header rule) meeting the 1px icy perimeter.
    `${root} [data-z3-tabs]::after { background: none; }`,
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { top: 0; box-shadow: none; background: linear-gradient(var(--z3-split-a), var(--z3-split-a)) 0 0 / 64px 2px no-repeat, linear-gradient(var(--z3-split-a), var(--z3-split-a)) 0 0 / 2px 28px no-repeat, linear-gradient(to right, transparent 64px, var(--z3-split-b) 64px) 0 0 / 100% 1px no-repeat, linear-gradient(to bottom, transparent 28px, var(--z3-split-b) 28px) 0 0 / 1px 100% no-repeat, linear-gradient(var(--z3-split-b), var(--z3-split-b)) 100% 0 / 1px 100% no-repeat, linear-gradient(var(--z3-split-b), var(--z3-split-b)) 0 100% / 100% 1px no-repeat; }`,
    // Crisp 45-degree chamfered alpine bevel (4.5px outward, 18px span) in the exact 1px ice perimeter.
    `${root} [data-z3-move-hint] { --z3-hint-depth: 6.5px; --z3-hint-length: 18px; background-color: transparent; border-radius: 0; }`,
    `${root} [data-z3-move-hint]::before { content: ""; position: absolute; inset: 0; background-color: var(--z3-split-b); }`,
    `${root} [data-z3-move-hint]::after { content: ""; position: absolute; inset: 0; background-color: var(--z3-pane); }`,
    sideHints(root, {
      left: "margin-left: -4.5px;",
      right: "margin-left: -1px;",
      up: "margin-top: -4.5px;",
      down: "margin-top: -1px;",
    }),
    sideHintBefore(root, {
      left: "clip-path: polygon(5px 0, 4.5px 0, 0 4.5px, 0 calc(100% - 4.5px), 4.5px 100%, 5px 100%);",
      right:
        "clip-path: polygon(1.5px 0, 2px 0, 100% 4.5px, 100% calc(100% - 4.5px), 2px 100%, 1.5px 100%);",
      up: "clip-path: polygon(0 5px, 0 4.5px, 4.5px 0, calc(100% - 4.5px) 0, 100% 4.5px, 100% 5px);",
      down: "clip-path: polygon(0 1.5px, 0 2px, 4.5px 100%, calc(100% - 4.5px) 100%, 100% 2px, 100% 1.5px);",
    }),
    sideHintAfter(root, {
      left: "clip-path: polygon(100% 0.4px, 5.5px 0.4px, 1px 4.9px, 1px calc(100% - 4.9px), 5.5px calc(100% - 0.4px), 100% calc(100% - 0.4px));",
      right:
        "clip-path: polygon(0 0.4px, 1px 0.4px, calc(100% - 1.25px) 4.9px, calc(100% - 1.25px) calc(100% - 4.9px), 1px calc(100% - 0.4px), 0 calc(100% - 0.4px));",
      up: "background-color: var(--z3-band); clip-path: polygon(0.4px 100%, 0.4px 5.5px, 4.9px 1px, calc(100% - 4.9px) 1px, calc(100% - 0.4px) 5.5px, calc(100% - 0.4px) 100%);",
      down: "clip-path: polygon(0.4px 0, 0.4px 1px, 4.9px calc(100% - 1.25px), calc(100% - 4.9px) calc(100% - 1.25px), calc(100% - 0.4px) 1px, calc(100% - 0.4px) 0);",
    }),
    // Chipped angular active tab with a sharp vermilion hairline and tabular badge.
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 2px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { border-radius: 0; clip-path: polygon(0 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%); background-color: color-mix(in oklab, var(--foreground) 12%, transparent); box-shadow: inset 0 -1.5px 0 #cc3024; }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(111 159 196 / 0.14); box-shadow: inset 0 -1.5px 0 #ba362b; }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
  ].join(" ");
};

// Warm chalk-white / dark obsidian plaster wall, bold 6px painted crimson + ivory/ink vertical spine, and outward architectural arches.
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
    // Quiet crimson hairline under the titlebar so the vertical painted left mural spine owns focus.
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, color-mix(in oklab, var(--z3-mural-red) 55%, transparent) 1.5px, transparent 1.5px); }`,
    // Refined 5px vertical painted mural spine (3.5px crimson + 1.5px stone/ink) over a quiet perimeter.
    frame(
      root,
      "inset 3.5px 0 0 var(--z3-mural-red), inset 5px 0 0 var(--z3-wall-hair), inset 0 0 0 1px var(--z3-frame)",
    ),
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-edge); }`,
    // Outward architectural arches opening cleanly through each edge: two-tone spine arch on left, 1px hairline arch elsewhere.
    `${root} [data-z3-move-hint] { --z3-hint-depth: 6px; --z3-hint-length: 18px; background-color: var(--z3-pane); box-sizing: border-box; border: 1px solid var(--z3-frame); }`,
    sideHints(root, {
      left: "width: 9px; height: 20px; margin-top: -10px; margin-left: -4px; border: 0; background-color: transparent;",
      right: "margin-left: 0px; border-left-width: 0; border-radius: 0 6px 6px 0;",
      up: "margin-top: -5px; border-bottom-width: 0; border-radius: 6px 6px 0 0; background-color: var(--z3-band);",
      down: "margin-top: 0px; border-top-width: 0; border-radius: 0 0 6px 6px;",
    }),
    `${root} [data-z3-move-hint="left"]::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 7.5px; background-color: var(--z3-mural-red); border-radius: 7.5px 0 0 7.5px; }`,
    `${root} [data-z3-move-hint="left"]::after { content: ""; position: absolute; left: 3.5px; right: 0; top: 3.5px; bottom: 3.5px; background-color: var(--z3-pane); box-sizing: border-box; border: 1.5px solid var(--z3-wall-hair); border-right-width: 0; border-radius: 4px 0 0 4px; }`,
    // Painted vertical crimson tab bar accent + crimson sidebar tab badge echoing the mural wall stripe.
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 2px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--foreground) 8%, transparent); box-shadow: inset 3px 0 0 #bf2922; }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(142 36 32 / 0.22); box-shadow: inset 3px 0 0 #9e2924; }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #bf2922; color: #fff8f6; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #8a221d; color: #f6eeea; }`,
  ].join(" ");
};

// Deep oceanic cobalt-navy / aged sea-chart parchment: dotted seams, brass-gold corner crop-marks, gold coin, and outward semicircular horizon domes.
const dotted = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${root} { --z3-gold: #d6b268; --z3-gold-line: #b6892e; } ${root}.dark { --z3-gold: #bd9a54; --z3-gold-line: #ba9852; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) calc(0.108 + l * 0.03) 0.044 254); --z3-band: oklch(from var(--z3-pane) calc(l + 0.034) calc(c + 0.008) h); --z3-on-band: #e6edf8; --z3-spark: var(--z3-gold); --z3-vivid: oklch(0.66 0.04 250); --code-background: color-mix(in oklab, var(--z3-pane), black 42%); background-image: ${FILM}; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) calc(0.905 + l * 0.03) 0.032 255); --z3-band: #efe0bc; --z3-on-band: #111c30; --z3-spark: #182847; --z3-vivid: #1d3969; --message-action-foreground: #e9d3a4; }`,
    // Remove default tab-bar groove so lone and split headers never stack a dark groove above the horizon band.
    `${root} [data-z3-tabs]::after { background: none; }`,
    // Crisp 2px brass-gold horizon bar along the focused (and lone) titlebar.
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-gold-line) 2px, transparent 2px); }`,
    // Dotted seams on inactive panes and inner edges of focused panes so every split seam stays consistent.
    `${root} { --z3-dots: color-mix(in oklab, var(--foreground) 42%, transparent); } ${root}.dark { --z3-dots: rgb(184 204 232 / 0.42); }`,
    `${root} [data-z3-split] [data-z3-cell]:not([data-focused])::before { background-image: radial-gradient(circle, var(--z3-dots) 0 0.5px, transparent 0.85px), radial-gradient(circle, var(--z3-dots) 0 0.5px, transparent 0.85px); background-size: calc(var(--z3-inner-left, 0) * 1px) 4px, 4px calc(var(--z3-inner-top, 0) * 1px); background-position: 0 0, 0 0; background-repeat: repeat-y, repeat-x; }`,
    // Open corner crop-marks (10-11px, staying clear of 12px titlebar padding) + inner dotted seams instead of a closed box.
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { top: 0; right: 0; bottom: 0; box-shadow: none; background: linear-gradient(var(--z3-gold-line), var(--z3-gold-line)) 0 0 / 11px 2px no-repeat, linear-gradient(var(--z3-gold-line), var(--z3-gold-line)) 0 0 / 2px 11px no-repeat, linear-gradient(var(--z3-vivid), var(--z3-vivid)) 100% 0 / 10px 1.5px no-repeat, linear-gradient(var(--z3-vivid), var(--z3-vivid)) 100% 0 / 1.5px 10px no-repeat, linear-gradient(var(--z3-vivid), var(--z3-vivid)) 0 100% / 10px 1.5px no-repeat, linear-gradient(var(--z3-vivid), var(--z3-vivid)) 0 100% / 1.5px 10px no-repeat, linear-gradient(var(--z3-vivid), var(--z3-vivid)) 100% 100% / 10px 1.5px no-repeat, linear-gradient(var(--z3-vivid), var(--z3-vivid)) 100% 100% / 1.5px 10px no-repeat, radial-gradient(circle, var(--z3-dots) 0 0.5px, transparent 0.85px) 0 0 / calc(var(--z3-inner-left, 0) * 1px) 4px repeat-y, radial-gradient(circle, var(--z3-dots) 0 0.5px, transparent 0.85px) 0 0 / 4px calc(var(--z3-inner-top, 0) * 1px) repeat-x; }`,
    // Corner registration dots tucked cleanly inside the crop-marks + top-left gold coin (3..8px, clear of icons).
    `${root} [data-z3-cell]::after { content: ""; position: absolute; inset: 3px; z-index: 61; pointer-events: none; --z3-dot: radial-gradient(circle, var(--z3-dot-color) 0 0.75px, transparent 1.25px); background: var(--z3-coin, var(--z3-dot) 0 0 / 3px 3px no-repeat), var(--z3-dot) 100% 0 / 3px 3px no-repeat, var(--z3-dot) 0 100% / 3px 3px no-repeat, var(--z3-dot) 100% 100% / 3px 3px no-repeat; }`,
    `${root} [data-z3-split] [data-z3-cell]:not([data-focused])::after { opacity: 0.45; }`,
    `${root} [data-z3-cell][data-focused]::after { --z3-coin: radial-gradient(circle, var(--z3-gold-line) 0 2.2px, transparent 2.7px) 0 0 / 5.5px 5.5px no-repeat; }`,
    `${root} { --z3-dot-color: color-mix(in oklab, var(--foreground) 52%, transparent); } ${root}.dark { --z3-dot-color: rgb(214 226 244 / 0.65); }`,
    // Delicate semicircular brass-gold horizon dome (5px outward, 12px diameter) arching cleanly over the dotted seam.
    `${root} [data-z3-move-hint] { --z3-hint-depth: 6px; --z3-hint-length: 12px; background-color: var(--z3-pane); box-sizing: border-box; border: 1px solid var(--z3-gold-line); }`,
    sideHints(root, {
      left: "margin-left: -5px; border-right-width: 0; border-radius: 9999px 0 0 9999px;",
      right: "margin-left: 0px; border-left-width: 0; border-radius: 0 9999px 9999px 0;",
      up: "margin-top: -5px; border-bottom-width: 0; border-radius: 9999px 9999px 0 0; background-color: var(--z3-band);",
      down: "margin-top: 0px; border-top-width: 0; border-radius: 0 0 9999px 9999px;",
    }),
    // Active tab with a dotted top hairline (no border layout shift) and crisp gold horizon bottom rule.
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 3px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--foreground) 8%, transparent); background-image: radial-gradient(circle, var(--z3-dots) 0 0.65px, transparent 0.95px); background-size: 4px 2px; background-position: 0 1px; background-repeat: repeat-x; box-shadow: inset 0 -2px 0 var(--z3-gold-line); }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-gold); color: #111c30; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-gold); color: #0b162b; }`,
  ].join(" ");
};

// Pure 0-chroma silver-gelatin B&W print with a bold tangerine-orange graphic splash and outward 45-degree half-diamond boundary folds.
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
    // Stark matte darkroom headers anchored by a bold 2.5px tangerine-orange graphic rule.
    `${root}.dark [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-note) 2.5px, transparent 2.5px), ${BRUSH_DARK}; }`,
    `${root}:not(.dark) [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-note) 2.5px, transparent 2.5px); }`,
    // Crisp 3px tangerine-orange left accent on user messages and pure orange outline on the composer (unscoped by focus for zero restyle cost).
    `${root} [data-z3-cell] [data-user-message-bubble] { box-shadow: inset 3px 0 0 var(--z3-note); }`,
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-note); }`,
    frame(root, "inset 0 0 0 1.5px var(--z3-frame)"),
    // Remove default tab groove so the square tab outline never doubles on the top pane frame.
    `${root} [data-z3-tabs]::after { background: none; }`,
    // Bold 12x12px tangerine-orange square inset cleanly inside the tab bar's right end.
    // Drawn with background-image (not background-color) so contrastAudit does not read it as a full-bar veil.
    `${root} [data-z3-tabs]::before { content: ""; position: absolute; right: 10px; top: 50%; margin-top: -6px; width: 12px; height: 12px; pointer-events: none; background-image: linear-gradient(var(--z3-note), var(--z3-note)); }`,
    `${root} [data-z3-tabs] { padding-inline-end: 2.125rem; }`,
    // Crisp 45-degree hollow half-diamond fold (6px outward, 12px span) in the exact 1.5px silver-gelatin frame.
    `${root} [data-z3-move-hint] { --z3-hint-depth: 8px; --z3-hint-length: 12px; background-color: transparent; border-radius: 0; }`,
    `${root} [data-z3-move-hint]::before { content: ""; position: absolute; inset: 0; background-color: var(--z3-frame); }`,
    `${root} [data-z3-move-hint]::after { content: ""; position: absolute; inset: 0; background-color: var(--z3-pane); }`,
    sideHints(root, {
      left: "margin-left: -6px;",
      right: "margin-left: -1px;",
      up: "margin-top: -6px;",
      down: "margin-top: -1px;",
    }),
    sideHintBefore(root, {
      left: "clip-path: polygon(6.5px 0, 6px 0, 0 50%, 6px 100%, 6.5px 100%);",
      right: "clip-path: polygon(1.5px 0, 2px 0, 100% 50%, 2px 100%, 1.5px 100%);",
      up: "clip-path: polygon(0 6.5px, 0 6px, 50% 0, 100% 6px, 100% 6.5px);",
      down: "clip-path: polygon(0 1.5px, 0 2px, 50% 100%, 100% 2px, 100% 1.5px);",
    }),
    sideHintAfter(root, {
      left: "clip-path: polygon(100% 0.6px, 7.5px 0.6px, 2.1px 50%, 7.5px calc(100% - 0.6px), 100% calc(100% - 0.6px));",
      right:
        "clip-path: polygon(0 0.6px, 0.5px 0.6px, calc(100% - 2.1px) 50%, 0.5px calc(100% - 0.6px), 0 calc(100% - 0.6px));",
      up: "background-color: var(--z3-band); clip-path: polygon(0.6px 100%, 0.6px 7.5px, 50% 2.1px, calc(100% - 0.6px) 7.5px, calc(100% - 0.6px) 100%);",
      down: "clip-path: polygon(0.6px 0, 0.6px 0.5px, 50% calc(100% - 2.1px), calc(100% - 0.6px) 0.5px, calc(100% - 0.6px) 0);",
    }),
    // Square-cut print tabs with tangerine-orange bottom rule (distinct from mural's left bar) and solid orange sidebar badge.
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 1px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--foreground) 11%, transparent); box-shadow: inset 0 -2px 0 var(--z3-note), inset 0 0 0 1px color-mix(in oklab, var(--foreground) 30%, transparent); }`,
    `${root} [data-z3-tab-badge] { border-radius: 1px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-note); color: #0c0c0e; }`,
  ].join(" ");
};

// Jewel-toned nocturnal velvet press: sapphire/burgundy/pine/plum panes, twilight header with crimson stamp rule, and outward swallowtail bookmark ribbons.
const SPECKS_DARK = analogDust("clip-specks-dark", [244, 240, 234], 0.13, 48, 401);
const SPECKS_LIGHT = matteTooth("clip-paper-light", 180, [42, 34, 48], 0.032, 409);

const clipping = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    band(root),
    onBand(root),
    `${root} { --z3-stamp: #c43862; --z3-plum: #5a3880; } ${root}.dark { --z3-stamp: #b8426a; --z3-plum: #7d5ea6; }`,
    `${dark} { --z3-pane: oklch(from var(--z3-raw) 0.14 min(c * 0.72, 0.056) h); --z3-spark: #c64b74; --message-surface: oklch(from var(--z3-raw) 0.23 min(c * 0.78, 0.068) h); --z3-band: #1a132c; --z3-on-band: #f0ebe2; --code-background: color-mix(in oklab, var(--z3-pane), black 46%); background-image: ${SPECKS_DARK}; }`,
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.935 min(c * 0.16, 0.02) h); --z3-spark: var(--z3-stamp); --message-surface: oklch(from var(--z3-raw) 0.84 min(c * 0.85, 0.05) h); --z3-band: #26203d; --z3-on-band: #f6f4fa; background-image: ${SPECKS_LIGHT}; }`,
    // Signature wine-crimson stamp rule cleanly anchoring the royal-plum header.
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, var(--z3-stamp) 2px, transparent 2px); }`,
    frame(root, "inset 0 0 0 1.5px var(--z3-plum)"),
    // Petite outward swallowtail bookmark nib (5px outward, 16px span) fused cleanly to the plum frame.
    `${root} [data-z3-move-hint] { --z3-hint-depth: 5.5px; --z3-hint-length: 16px; background-color: var(--z3-plum); border-radius: 0; }`,
    sideHints(root, {
      left: "margin-left: -5px; clip-path: polygon(100% 0, 0 0, 42% 50%, 0 100%, 100% 100%);",
      right: "margin-left: 0.5px; clip-path: polygon(0 0, 100% 0, 58% 50%, 100% 100%, 0 100%);",
      up: "margin-top: -5px; clip-path: polygon(0 100%, 0 0, 50% 42%, 100% 0, 100% 100%);",
      down: "margin-top: 0.5px; clip-path: polygon(0 0, 0 100%, 50% 58%, 100% 100%, 100% 0);",
    }),
    // Cleanly rounded editorial tab carrying the matching crimson stamp rule.
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 4px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--z3-plum) 18%, transparent); box-shadow: inset 0 -1.5px 0 var(--z3-stamp); }`,
    `${root} [data-z3-tab-badge] { border-radius: 2px; }`,
    `${root} [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: var(--z3-plum); color: #f6f4fa; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge] { background-color: #634889; color: #f6f2fa; }`,
  ].join(" ");
};

// Sun-bleached archival teal: warm sunlight wash, sparse 16mm dust, seamless 7px 35mm slide mount, and outward twin 16mm sprockets.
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
    `${light} { --z3-pane: oklch(from var(--z3-raw) 0.875 min(c * 0.56, 0.05) h); --z3-well: color-mix(in oklab, var(--z3-pane), #fcfcf8 66%); --code-background: var(--z3-well); --foreground: #072220; --z3-band: oklch(from var(--z3-pane) calc(l + 0.045) calc(c * 0.65) h); --z3-on-band: #072220; --z3-print: #faf6ea; --message-surface: oklch(from var(--z3-raw) 0.96 min(c * 0.25, 0.022) h); background-image: ${BOARDS_DUST_LIGHT}, ${BOARDS_GRAIN_LIGHT}, linear-gradient(transparent, rgb(248 240 222 / 0.56)); background-size: auto, auto, 100% 13rem; background-position: 0 0, 0 0, 0 100%; background-repeat: repeat, repeat, no-repeat; }`,
    // Shaded mist light veil drops luminance cleanly (~4 L*) while holding code contrast >= 3:1; scoped so mode deepens.
    `${root}:not(.dark):not([data-z3-mode]) [data-z3-split] [data-z3-cell]:not([data-focused])::before { --z3-veil: 28%; --z3-veil-color: oklch(from var(--background) calc(l - 0.14) calc(c * 0.65) h); }`,
    `${root} [data-z3-tabs]::after { background: none; }`,
    `${root} [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to top, color-mix(in oklab, var(--foreground) 14%, transparent) 1px, transparent 1px); }`,
    // Clip tightly to the 7px slide mount (zero overflow-clip-margin bleed on header or bottom corners).
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused] { border-radius: 7px; overflow-clip-margin: 0px; }`,
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused] [data-chat-header] { border-radius: 7px 7px 0 0; }`,
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-frame-radius: 7px; --z3-frame-top: 0 0 transparent; inset: 0; --z3-hue-line: inset 0 0 0 2px var(--z3-print); box-shadow: var(--z3-hue-line); }`,
    `${root}:not(.dark) [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { box-shadow: inset 0 0 0 2px var(--z3-print), inset 0 0 0 3px rgb(8 46 44 / 0.42); }`,
    // 35mm slide-mount sprocket perforation (3.5px outward, 14px span): ::before punches a 6px gate gap through the 2px mount between two 4px teeth.
    `${root} [data-z3-move-hint] { --z3-hint-depth: 5.5px; --z3-hint-length: 14px; background-color: transparent; border-radius: 0; }`,
    `${root} [data-z3-move-hint]::before { content: ""; position: absolute; background-color: var(--z3-pane); }`,
    `${root} [data-z3-move-hint]::after { content: ""; position: absolute; }`,
    sideHints(root, {
      left: "margin-left: -3.5px;",
      right: "margin-left: -2px;",
      up: "margin-top: -3.5px;",
      down: "margin-top: -2px;",
    }),
    sideHintBefore(root, {
      left: "top: 4px; bottom: 4px; left: 3.5px; right: 0;",
      right: "top: 4px; bottom: 4px; left: -0.5px; width: 2.5px;",
      up: "left: 4px; right: 4px; top: 3.5px; bottom: 0; background-color: var(--z3-band);",
      down: "left: 4px; right: 4px; top: -0.5px; height: 2.5px;",
    }),
    sideHintAfter(root, {
      left: "top: 0; bottom: 0; left: 0; width: 4.5px; background-image: linear-gradient(to bottom, var(--z3-print) 0 4px, transparent 4px 10px, var(--z3-print) 10px 14px);",
      right:
        "top: 0; bottom: 0; right: 0; width: 4.5px; background-image: linear-gradient(to bottom, var(--z3-print) 0 4px, transparent 4px 10px, var(--z3-print) 10px 14px);",
      up: "left: 0; right: 0; top: 0; height: 4.5px; background-image: linear-gradient(to right, var(--z3-print) 0 4px, transparent 4px 10px, var(--z3-print) 10px 14px);",
      down: "left: 0; right: 0; bottom: 0; height: 4.5px; background-image: linear-gradient(to right, var(--z3-print) 0 4px, transparent 4px 10px, var(--z3-print) 10px 14px);",
    }),
    // Miniature cream slide-frame active tab (inset keyline never clips against the tab strip) and vintage badge.
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 4px; }`,
    `${root}:not(.dark) [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(250 246 234 / 0.62); box-shadow: inset 0 0 0 1px rgb(10 48 46 / 0.34), inset 0 0 0 2.5px #faf6ea; }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { background-color: rgb(118 180 176 / 0.13); box-shadow: inset 0 0 0 1.5px rgb(182 204 198 / 0.48); }`,
    `${root} [data-z3-tab-badge] { border-radius: 3px; }`,
  ].join(" ");
};

// Warm roasted espresso-umber & studio linen gouache: rich pigment washes, 4px dry-brush stroke, and outward gouache paint dabs.
const PAPER_LIGHT = matteTooth("gouache-paper-light", 160, [68, 56, 36], 0.03, 461);
const PAPER_DARK = matteTooth("gouache-paper-dark", 160, [242, 234, 214], 0.024, 467);
const DAB_MASK = {
  left: gouacheDabMask("gouache-dab-l", "left"),
  right: gouacheDabMask("gouache-dab-r", "right"),
  up: gouacheDabMask("gouache-dab-u", "up"),
  down: gouacheDabMask("gouache-dab-d", "down"),
} as const;

const gouache = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light} { --z3-pane: color-mix(in oklab, var(--z3-raw) 25%, #f5f1e6); --message-surface: oklch(from var(--z3-raw) 0.84 min(c * 1.05, 0.1) h); --contrast-message-foreground: #17180f; --z3-band: #fcfaf4; --z3-on-band: #17180f; --z3-paint: oklch(from var(--z3-raw) 0.54 min(c * 1.25, 0.15) h); --z3-paint-frame: oklch(from var(--z3-raw) 0.43 min(c * 1.25, 0.14) h); background-image: ${PAPER_LIGHT}; }`,
    `${dark} { --z3-pane: oklch(from color-mix(in oklab, var(--z3-raw) 18%, #140f08) 0.145 min(c * 1.0, 0.038) h); --code-background: color-mix(in oklab, var(--z3-pane), #060402 42%); --z3-well: color-mix(in oklab, var(--z3-pane), #f2e8cf 6%); --message-surface: oklch(from var(--z3-raw) 0.24 min(c * 0.72, 0.064) h); --contrast-message-foreground: #f2ece0; --z3-band: oklch(from color-mix(in oklab, var(--z3-pane), #b8a47c 14%) 0.185 c h); --z3-on-band: #f2ece0; --z3-paint: oklch(from var(--z3-raw) 0.55 min(c * 1.05, 0.12) h); --z3-paint-frame: oklch(from var(--z3-raw) 0.56 min(c * 1.0, 0.11) h); background-image: ${PAPER_DARK}; }`,
    // Bold 4px tapered dry-brush stroke masked at natural 420px bitmap width (never stretched into dashes).
    `${root} [data-z3-cell][data-focused] [data-chat-header]::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 4px; pointer-events: none; background-color: var(--z3-paint); -webkit-mask-image: ${DRY_BRUSH}; mask-image: ${DRY_BRUSH}; -webkit-mask-size: 420px 4px; mask-size: 420px 4px; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; }`,
    // Painterly frame: solid studio pigment perimeter with a pigmented bottom easel bar.
    frame(
      root,
      "inset 0 0 0 1px var(--z3-paint-frame), inset 0 -2px 0 color-mix(in oklab, var(--z3-paint) 65%, transparent)",
    ),
    // Organic dry-brushed gouache arch (7x22px): ::before breaks the 1px line, ::after masks a hand-brushed pigment curve.
    `${root} [data-z3-move-hint] { --z3-hint-depth: 7px; --z3-hint-length: 22px; background-color: transparent; border-radius: 0; }`,
    `${root} [data-z3-move-hint]::before { content: ""; position: absolute; background-color: var(--z3-pane); }`,
    `${root} [data-z3-move-hint]::after { content: ""; position: absolute; inset: 0; background-color: var(--z3-paint-frame); -webkit-mask-size: 100% 100%; mask-size: 100% 100%; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat; }`,
    sideHints(root, {
      left: "margin-left: -5px;",
      right: "margin-left: -1px;",
      up: "margin-top: -5px;",
      down: "margin-top: -1px;",
    }),
    sideHintBefore(root, {
      left: "top: 3px; bottom: 3px; left: 5px; width: 2px;",
      right: "top: 3px; bottom: 3px; left: 0; width: 2px;",
      up: "left: 3px; right: 3px; top: 5px; height: 2px; background-color: var(--z3-band);",
      down: "left: 3px; right: 3px; top: 0; height: 2px;",
    }),
    sideHintAfter(root, {
      left: `-webkit-mask-image: ${DAB_MASK.left}; mask-image: ${DAB_MASK.left};`,
      right: `-webkit-mask-image: ${DAB_MASK.right}; mask-image: ${DAB_MASK.right};`,
      up: `-webkit-mask-image: ${DAB_MASK.up}; mask-image: ${DAB_MASK.up};`,
      down: `-webkit-mask-image: ${DAB_MASK.down}; mask-image: ${DAB_MASK.down};`,
    }),
    // Warm press-card active tab with a pigment dab underline, and lead-hue sidebar tab swatch.
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 5px; }`,
    `${root} [data-z3-tabs] [data-active-tab="true"] { background-color: color-mix(in oklab, var(--foreground) 8%, transparent); box-shadow: inset 0 -2px 0 oklch(from var(--z3-raw, #8aa83a) 0.54 min(c * 1.2, 0.14) h); }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { box-shadow: inset 0 -2px 0 oklch(from var(--z3-raw, #a79ec8) 0.58 min(c * 1.05, 0.12) h); }`,
    `${root} [data-z3-tab-badge] { border-radius: 4px; }`,
    `${root}:not(.dark) [data-z3-tab-group][data-active-tab] [data-z3-tab-badge][data-z3-hue] { background-color: oklch(from var(--z3-raw) 0.44 min(c * 1.25, 0.15) h); color: #faf9f4; }`,
    `${root}.dark [data-z3-tab-group][data-active-tab] [data-z3-tab-badge][data-z3-hue] { background-color: oklch(from var(--z3-raw) 0.64 min(c * 1.05, 0.12) h); color: #12100b; }`,
  ].join(" ");
};

// Bold flat poster: blunt 2px square frame fused to the solid bar, zero shadows, outward square folder-tab notches.
const poster = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    `${light}, ${dark} { ${MUTED} --workspace-titlebar-scroll-fade-height: 0px; --contrast-border: var(--border); }`,
    // Clean 10px breathing gap below the solid bar so user message bubbles never fuse into it.
    `${root} [data-z3-cell] .messages-timeline-scroll { padding-top: 0.625rem; }`,
    ownMessageInk(scope),
    band(root),
    onBand(root),
    `${light} { --z3-pane: var(--z3-raw); --foreground: #070a00; --z3-ink: #070a00; --z3-paper: #f6fbe8; --z3-well: oklch(from var(--z3-raw) 0.955 0.045 h); --code-background: #fafdf2; --z3-accent: #182500; --z3-spark: #070a00; --z3-vivid: #070a00; --z3-band: #070a00; --z3-on-band: #a2df34; --message-surface: #070a00; --contrast-message-foreground: #f6fbe8; --z3-edge: #070a00; --border: rgb(7 10 0 / 0.22); --error-foreground: oklch(0.35 0.15 25); --destructive-foreground: var(--error-foreground); --warning-foreground: oklch(0.36 0.09 60); --success-foreground: oklch(0.36 0.1 145); }`,
    `${dark} { --z3-pane: #050701; --z3-paper: #0c1105; --code-background: #0a0e04; --z3-well: #0d1206; --z3-band: oklch(from var(--z3-raw) 0.65 0.175 h); --z3-on-band: #070a00; --message-surface: var(--z3-band); --contrast-message-foreground: #070a00; --z3-edge: color-mix(in oklab, var(--z3-raw) 52%, black); --z3-accent: oklch(from var(--z3-raw) 0.76 0.175 h); --z3-spark: var(--z3-band); --z3-vivid: var(--z3-band); --border: color-mix(in oklab, var(--z3-raw) 22%, transparent); --error-foreground: oklch(0.82 0.11 22); --destructive-foreground: var(--error-foreground); }`,
    // Blunt flat geometry: no drop shadow (unlike `flat`), crisp composer outline on focused pane only.
    `${root} { --z3-composer-drop: 0px; --z3-composer-drop-x: 0px; }`,
    `${light} [data-chat-composer-surface], ${dark} [data-chat-composer-surface] { background-color: var(--z3-paper); }`,
    `${light} [data-slot="composer-shell"], ${dark} [data-slot="composer-shell"] { --chat-composer-outline: var(--z3-edge); }`,
    `${root} :is(.dropdown-glass, .dialog-glass) { --glass-opacity: 100%; border-color: var(--foreground); }`,
    // Clean pale-sage chalk veil scoped with :not([data-z3-mode]) so mode spotlight still deepens cleanly.
    `${root}:not(.dark) { --z3-inactive-sat: 1; }`,
    `${root}:not(.dark):not([data-z3-mode]) [data-z3-split] [data-z3-cell]:not([data-focused])::before { --z3-veil: 34%; --z3-veil-color: #dfeec0; }`,
    // Crisp 1px divider separates the full-bleed acid-green light sidebar from the panes.
    `${root}:not(.dark) [data-app-sidebar] [data-sidebar="sidebar"] { box-shadow: inset -1px 0 0 rgb(7 10 0 / 0.85); }`,
    // Bold 2px solid square frame fused seamlessly to the solid titlebar.
    frame(root, "inset 0 0 0 2px var(--z3-band)"),
    // Crisp 90-degree square folder-tab step (4.5px outward, 18px span) in the exact 2px poster frame.
    `${root} [data-z3-move-hint] { --z3-hint-depth: 6.5px; --z3-hint-length: 18px; background-color: var(--z3-pane); box-sizing: border-box; border: 2px solid var(--z3-band); border-radius: 0; }`,
    sideHints(root, {
      left: "margin-left: -4.5px; border-right-width: 0; border-radius: 0;",
      right: "margin-left: -1px; border-left-width: 0; border-radius: 0;",
      up: "margin-top: -4.5px; border-bottom-width: 0; border-radius: 0; background-color: var(--z3-band);",
      down: "margin-top: -1px; border-top-width: 0; border-radius: 0;",
    }),
    // Sharp rectangular active tab + consistent lowercase condensed voice on both tab strip and sidebar tab headers.
    `${root} [data-z3-tabs], ${root} [data-z3-tabs] button, ${root} [data-z3-tab-group] > div > button { font-family: "Arial Narrow", Arial, ui-sans-serif, sans-serif; letter-spacing: -0.02em; text-transform: lowercase; }`,
    `${root} [data-z3-tabs] [data-active-tab] { border-radius: 2px; }`,
    `${root}:not(.dark) [data-z3-tabs] [data-active-tab="true"] { background-color: #070a00; color: #a2df34; --contrast-foreground: #a2df34; --contrast-muted-foreground: #8ace00; }`,
    `${root}.dark [data-z3-tabs] [data-active-tab="true"] { background-color: #6ea400; color: #060800; --contrast-foreground: #060800; --contrast-muted-foreground: #142000; }`,
    `${root} [data-z3-tabs]::after { height: 1px; inset: auto 0 0; mask-image: none; background: rgb(7 10 0 / 0.85); }`,
    `${root}.dark [data-z3-tabs]::after { background: rgb(138 206 0 / 0.35); }`,
    `${root} [data-z3-tab-badge] { border-radius: 0; font-family: "Arial Narrow", Arial, ui-sans-serif, sans-serif; }`,
  ].join(" ");
};

// Lush iridescent twilight glass under film grain: bandless atmospheric top haze, two-tone glass bevel, and outward glowing prismatic glass lips.
const DREAM_GRAIN = matteTooth("dream-grain", 160, [255, 255, 255], 0.045, 487);

const dream = (scope: Scope) => {
  const { root, light, dark } = scope;
  return [
    seeThrough(scope),
    `${light} { --z3-tint: 12%; --z3-glow: oklch(from var(--z3-pop) 0.91 min(c * 0.8, 0.05) h); --z3-band-mark: var(--z3-accent); }`,
    `${dark} { --z3-tint: 10%; --z3-glow: oklch(from var(--z3-pop) 0.21 min(c * 0.8, 0.072) h); --z3-band-mark: var(--z3-accent); }`,
    `${light}, ${dark} { --message-surface: color-mix(in oklab, var(--z3-pop) 18%, color-mix(in oklab, var(--z3-pane) 76%, transparent)); background-image: ${DREAM_GRAIN}, radial-gradient(140% 115% at 50% 0%, color-mix(in oklab, var(--z3-glow) 44%, transparent), transparent 76%); background-size: 160px 160px, 100% 54%; background-repeat: repeat, no-repeat; }`,
    // Prismatic specular hairline under the bandless focused (and lone) titlebar.
    `${root}.dark [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to right, transparent, rgb(186 172 224 / 0.34) 18%, rgb(212 154 114 / 0.3) 82%, transparent); background-size: 100% 1px; background-position: 0 100%; background-repeat: no-repeat; }`,
    `${root}:not(.dark) [data-z3-cell][data-focused] [data-chat-header] { background-image: linear-gradient(to right, transparent, rgb(86 74 146 / 0.36) 18%, rgb(176 112 96 / 0.3) 82%, transparent); background-size: 100% 1px; background-position: 0 100%; background-repeat: no-repeat; }`,
    // Glass rims in place of the hairline dividers: faint highlight on top-left and shade on bottom-right.
    `${root} [data-z3-cell]::before { background-image: none; }`,
    `${root} [data-z3-cell]::after { content: ""; position: absolute; inset: 0; z-index: 60; pointer-events: none; box-shadow: inset 1px 1px 0 var(--z3-rim-light), inset -1px -1px 0 var(--z3-rim-shade); }`,
    `${root} { --z3-rim-light: rgb(255 255 255 / 0.42); --z3-rim-shade: rgb(23 17 31 / 0.1); } ${root}.dark { --z3-rim-light: rgb(255 255 255 / 0.08); --z3-rim-shade: rgb(0 0 0 / 0.5); }`,
    // Crisp uniform 1.5px two-tone prismatic glass rim (opaque-matched so notches never mismatch or double-blend).
    `${light} { --z3-rim-tl: color-mix(in oklab, #564a92 66%, var(--z3-pane)); --z3-rim-br: color-mix(in oklab, #a86454 62%, var(--z3-pane)); --z3-focus-ring: inset 1.5px 1.5px 0 var(--z3-rim-tl), inset -1.5px -1.5px 0 var(--z3-rim-br); }`,
    `${dark} { --z3-rim-tl: color-mix(in oklab, #b6a4de 62%, var(--z3-pane)); --z3-rim-br: color-mix(in oklab, #d29262 58%, var(--z3-pane)); --z3-focus-ring: inset 1.5px 1.5px 0 var(--z3-rim-tl), inset -1.5px -1.5px 0 var(--z3-rim-br); --z3-well: color-mix(in oklab, var(--z3-pane), var(--foreground) 9%); --code-background: color-mix(in oklab, var(--z3-pane), black 26%); }`,
    // Round the focused cell to match its 7px rim so square ground never pokes past the glass corner.
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused] { border-radius: 7px; overflow-clip-margin: 0px; }`,
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::before { --z3-frame-radius: 7px; --z3-frame-top: 0 0 transparent; inset: 0; box-shadow: var(--z3-focus-ring); }`,
    `${root} [data-z3-split] [data-z3-cell][data-z3-hue][data-focused]::after { box-shadow: none; }`,
    // Remove the default groove so the tab bar never stacks lines above the focused glass rim.
    `${root} [data-z3-tabs]::after { background: none; }`,
    // Sleek outward prismatic glass lip (4.5px outward, 20px span) matching each side's exact 1.5px bevel color & width.
    `${root} [data-z3-move-hint] { --z3-hint-depth: 6px; --z3-hint-length: 20px; background-color: var(--z3-pane); box-sizing: border-box; border: 1.5px solid var(--z3-rim-tl); }`,
    sideHints(root, {
      left: "margin-left: -4.5px; border-right-width: 0; border-radius: 6px 0 0 6px; box-shadow: -1.5px 0 5px color-mix(in oklab, var(--z3-rim-tl) 46%, transparent); clip-path: inset(-10px 0 -10px -10px);",
      right:
        "margin-left: -1.5px; border-left-width: 0; border-color: var(--z3-rim-br); border-radius: 0 6px 6px 0; box-shadow: 1.5px 0 5px color-mix(in oklab, var(--z3-rim-br) 46%, transparent); clip-path: inset(-10px -10px -10px -1px);",
      up: "margin-top: -4.5px; border-bottom-width: 0; border-radius: 6px 6px 0 0; background-color: color-mix(in oklab, var(--z3-glow) 44%, var(--z3-pane)); box-shadow: 0 -1.5px 5px color-mix(in oklab, var(--z3-rim-tl) 46%, transparent); clip-path: inset(-10px -10px 0 -10px);",
      down: "margin-top: -1.5px; border-top-width: 0; border-color: var(--z3-rim-br); border-radius: 0 0 6px 6px; box-shadow: 0 1.5px 5px color-mix(in oklab, var(--z3-rim-br) 46%, transparent); clip-path: inset(-1px -10px -10px -10px);",
    }),
    // Cover subpixel snapping across the mouth of right/down without letting border legs enter the pane.
    `${root} [data-z3-move-hint="right"]::after { content: ""; position: absolute; top: 0; bottom: 0; left: -0.75px; width: 1px; background-color: var(--z3-pane); }`,
    `${root} [data-z3-move-hint="down"]::after { content: ""; position: absolute; left: 0; right: 0; top: -0.75px; height: 1px; background-color: var(--z3-pane); }`,
    // Frosted glass-rim active tab echoing the pane glass bevel (zero live blur).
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
