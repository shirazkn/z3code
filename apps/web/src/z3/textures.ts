type CanvasDraw = (
  ctx: OffscreenCanvasRenderingContext2D,
  width: number,
  height: number,
  scale: number,
) => void;

interface Texture {
  readonly width: number;
  readonly height: number;
  readonly draw: CanvasDraw;
}

const textures = new Map<string, Texture>();
const baked = new Set<string>();
const inflight = new Map<string, Promise<readonly [string, string]>>();
const SCALE = 2;

/** A CSS image drawn once on an offscreen 2x canvas; blank until `bakeTextures` has drawn it. */
export function texture(name: string, width: number, height: number, draw: CanvasDraw): string {
  textures.set(name, { width, height, draw });
  return `var(--z3-texture-${name}, none)`;
}

// A bitmap, because live SVG filters draw again on each raster of a pane.
async function bake(name: string): Promise<readonly [string, string]> {
  const { width, height, draw } = textures.get(name)!;
  const canvas = new OffscreenCanvas(width * SCALE, height * SCALE);
  draw(canvas.getContext("2d")!, canvas.width, canvas.height, SCALE);
  const url = URL.createObjectURL(await canvas.convertToBlob());
  return [`--z3-texture-${name}`, `image-set(url("${url}") ${SCALE}x)`];
}

/** Draws the textures `css` names, once each. One style change sets them all. */
export async function bakeTextures(css: string): Promise<void> {
  const named = [...css.matchAll(/--z3-texture-([\w-]+)/g)].map(([, name]) => name!);
  const missing = [...new Set(named)].filter((name) => !baked.has(name) && textures.has(name));
  if (missing.length === 0) return;
  const jobs = missing.map((name) => {
    let pending = inflight.get(name);
    if (!pending) {
      pending = bake(name).finally(() => inflight.delete(name));
      inflight.set(name, pending);
    }
    return pending;
  });
  const drawn = await Promise.all(jobs);
  const { style } = document.documentElement;
  for (let i = 0; i < drawn.length; i++) {
    const [property, value] = drawn[i]!;
    style.setProperty(property, value);
    baked.add(missing[i]!);
  }
}
