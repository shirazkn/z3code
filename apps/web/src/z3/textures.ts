interface Texture {
  readonly width: number;
  readonly height: number;
  readonly body: string;
}

const textures = new Map<string, Texture>();
const baked = new Set<string>();
const SCALE = 2;

/** A CSS image drawn by SVG markup; blank until `bakeTextures` has drawn it. */
export function texture(name: string, width: number, height: number, body: string): string {
  textures.set(name, { width, height, body });
  return `var(--z3-texture-${name}, none)`;
}

// A bitmap, because an SVG background draws again, filters and all, on each raster of its pane.
async function bake(name: string): Promise<readonly [string, string]> {
  const { width, height, body } = textures.get(name)!;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'>${body}</svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = new OffscreenCanvas(width * SCALE, height * SCALE);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  const url = URL.createObjectURL(await canvas.convertToBlob());
  return [`--z3-texture-${name}`, `image-set(url("${url}") ${SCALE}x)`];
}

/** Draws the textures `css` names, once each. One style change sets them all. */
export async function bakeTextures(css: string): Promise<void> {
  const named = [...css.matchAll(/--z3-texture-([\w-]+)/g)].map(([, name]) => name!);
  const missing = [...new Set(named)].filter((name) => !baked.has(name));
  if (missing.length === 0) return;
  for (const name of missing) baked.add(name);
  const drawn = await Promise.all(missing.map(bake));
  const { style } = document.documentElement;
  for (const [property, value] of drawn) style.setProperty(property, value);
}
