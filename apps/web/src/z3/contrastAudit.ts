import { BUILT_IN_THEME_IDS } from "@t3tools/shared/themePalettes";

import {
  readAppearanceModePreference,
  readThemePreference,
  setAppearanceMode,
  setTheme,
} from "../hooks/useTheme";
import { getCustomThemes } from "../themePalette";

type Rgba = readonly [number, number, number, number];

export interface ContrastFailure {
  readonly theme: string;
  readonly mode: "light" | "dark";
  readonly region: string;
  readonly text: string;
  readonly ratio: number;
  readonly fg: string;
  readonly bg: string;
}

const REGIONS = '[data-z3-cell], [data-sidebar="sidebar"], [data-z3-tabs]';
const FADED = "[data-z3-split] [data-z3-cell]:not([data-focused])";

const canvas = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;

function rgba(css: string): Rgba {
  canvas.clearRect(0, 0, 1, 1);
  canvas.fillStyle = "transparent";
  canvas.fillStyle = css;
  canvas.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
  return [r!, g!, b!, a! / 255];
}

const over = (top: Rgba, under: Rgba): Rgba => {
  const mix = (i: number) => top[i]! * top[3] + under[i]! * (1 - top[3]);
  return [mix(0), mix(1), mix(2), 1];
};

function luminance(color: Rgba): number {
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(color[0]) + 0.7152 * channel(color[1]) + 0.0722 * channel(color[2]);
}

function contrast(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].toSorted((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const hex = (c: Rgba) =>
  `#${[0, 1, 2].map((i) => Math.round(c[i]!).toString(16).padStart(2, "0")).join("")}`;

/** The visible text of one region against what lies under it, at its rendered opacity. */
function measureRegion(region: Element, label: string): Omit<ContrastFailure, "theme" | "mode">[] {
  const bounds = region.getBoundingClientRect();
  const failures: Omit<ContrastFailure, "theme" | "mode">[] = [];
  const seen = new Set<Element>();
  const artwork = [...document.querySelectorAll(".sidebar-stage-backdrop")].map((art) =>
    art.getBoundingClientRect(),
  );
  const walker = document.createTreeWalker(region, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const text = node.textContent?.trim() ?? "";
    const element = node.parentElement;
    if (text === "" || element === null || seen.has(element)) continue;
    seen.add(element);
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const hidden = rect.width < 1 || rect.bottom < bounds.top || rect.top > bounds.bottom;
    // Separators like "·" and aria-hidden glyphs are decoration; code punctuation is not.
    const decorative =
      (!/[\p{L}\p{N}]/u.test(text) && element.closest("pre") === null) ||
      element.closest('[aria-hidden="true"]') !== null;
    // Dev builds draw artwork behind the sidebar's top; this check cannot see it.
    const onArt = artwork.some(
      (art) => rect.top < art.bottom && rect.bottom > art.top && rect.left < art.right,
    );
    if (hidden || decorative || onArt || style.visibility !== "visible") continue;
    let opacity = 1;
    const chain: Element[] = [];
    for (let at: Element | null = element; at !== null; at = at.parentElement) {
      chain.push(at);
      if (region.contains(at)) opacity *= Number(getComputedStyle(at).opacity);
    }
    // Text that shows only on hover.
    if (opacity < 0.05) continue;
    let under: Rgba = [255, 255, 255, 1];
    for (const at of chain.toReversed()) {
      const fill = rgba(getComputedStyle(at).backgroundColor);
      if (fill[3] > 0) under = over(fill, under);
    }
    const ink = rgba(element instanceof SVGElement ? style.fill : style.color);
    const fg = over([ink[0], ink[1], ink[2], ink[3] * opacity], under);
    const size = Number.parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    const ratio = contrast(fg, under);
    // A faded pane in a split may drop to 3:1 by design; the focused pane may not.
    const faded = region.matches(FADED);
    if (ratio < (large || faded ? 3 : 4.5)) {
      failures.push({
        region: label,
        text: text.slice(0, 40),
        ratio: +ratio.toFixed(2),
        fg: hex(fg),
        bg: hex(under),
      });
    }
  }
  return failures;
}

const settle = () =>
  new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

/**
 * Switches through every theme in light and dark and returns each visible text under WCAG AA
 * (4.5:1; 3:1 for large text and light faded panes), then restores the user's theme. Dev only: Z3CODE.md.
 */
export async function auditContrast(
  themes: ReadonlyArray<string> = [
    "system",
    ...BUILT_IN_THEME_IDS,
    ...getCustomThemes().map((t) => t.id),
  ],
): Promise<ContrastFailure[]> {
  const theme = readThemePreference();
  const mode = readAppearanceModePreference(theme);
  const failures: ContrastFailure[] = [];
  try {
    for (const appearance of ["light", "dark"] as const) {
      setAppearanceMode(appearance);
      for (const id of themes) {
        setTheme(id);
        await settle();
        for (const region of document.querySelectorAll(REGIONS)) {
          // Dark mode fades unfocused panes to low contrast by design (z3.css).
          if (appearance === "dark" && region.matches(FADED)) continue;
          const label = region.hasAttribute("data-z3-cell")
            ? `pane${region.hasAttribute("data-focused") ? " (focused)" : ""}`
            : region.hasAttribute("data-z3-tabs")
              ? "tab bar"
              : "sidebar";
          for (const failure of measureRegion(region, label)) {
            failures.push({ theme: id, mode: appearance, ...failure });
          }
        }
      }
    }
  } finally {
    setTheme(theme);
    setAppearanceMode(mode);
  }
  return failures;
}
