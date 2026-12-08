import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import type * as Electron from "electron";

class ContextMenuMediaPathLookupError extends Schema.TaggedError<ContextMenuMediaPathLookupError>()(
  "ContextMenuMediaPathLookupError",
  { cause: Schema.Defect() },
) {}

const MAX_PATH_LENGTH = 4096;
const LOOKUP_TIMEOUT = "150 millis";
const SIGNATURE_EDGE_CHARS = 128;

/** Returns whether `value` looks like an absolute local filesystem path (not an asset URL). */
export function isLocalMediaFilePath(value: string): boolean {
  if (value.length === 0 || value.length > MAX_PATH_LENGTH || /[\r\n\0]/.test(value)) {
    return false;
  }
  if (/^\/(?!\/)/.test(value)) {
    return !value.startsWith("/api/assets/");
  }
  return /^[a-z]:[\\/]/i.test(value);
}

/**
 * Resolves an explicit local file path (`data-path`, `data-source-path`, `data-file-path`, or
 * absolute `title`) on the right-clicked media element inside `frame` by matching `params.srcURL`.
 */
export function resolveContextMenuMediaPath(
  frame: Electron.WebFrameMain | null | undefined,
  params: Pick<Electron.ContextMenuParams, "mediaType" | "srcURL">,
): Effect.Effect<string | null> {
  if (
    (params.mediaType !== "video" &&
      params.mediaType !== "audio" &&
      params.mediaType !== "image") ||
    !frame ||
    frame.isDestroyed() ||
    !params.srcURL
  ) {
    return Effect.succeed(null);
  }
  const src = params.srcURL;
  const sig = {
    len: src.length,
    head: src.slice(0, SIGNATURE_EDGE_CHARS),
    tail: src.slice(-SIGNATURE_EDGE_CHARS),
  };
  const tag =
    params.mediaType === "video" ? "video" : params.mediaType === "audio" ? "audio" : "img";
  // Match by length + edges so multi-megabyte data: URIs stay O(1) to serialize into the frame.
  const script = `(() => {
    const s = ${JSON.stringify(sig)};
    const m = (v) => typeof v === "string" && v.length === s.len && v.startsWith(s.head) && v.endsWith(s.tail);
    const read = (el) => {
      if (!el) return null;
      const direct = el.getAttribute("data-path") || el.getAttribute("data-source-path") || el.getAttribute("data-file-path");
      if (direct) return direct.trim();
      const title = el.getAttribute("title");
      if (title && (/^\\/(?!\\/)/.test(title.trim()) || /^[a-z]:[\\\\/]/i.test(title.trim()))) return title.trim();
      const host = el.closest("[data-path], [data-source-path], [data-file-path]");
      if (host) {
        const attr = host.getAttribute("data-path") || host.getAttribute("data-source-path") || host.getAttribute("data-file-path");
        if (attr) return attr.trim();
      }
      return null;
    };
    const visit = (root) => {
      for (const el of root.querySelectorAll(${JSON.stringify(tag)})) {
        if (m(el.currentSrc) || m(el.src)) {
          const hit = read(el);
          if (hit) return hit;
        }
        if (${JSON.stringify(tag !== "img")}) {
          for (const srcEl of el.querySelectorAll("source")) {
            if (m(srcEl.src)) {
              const hit = read(srcEl) || read(el);
              if (hit) return hit;
            }
          }
        }
      }
      for (const node of root.querySelectorAll("*")) {
        if (node.shadowRoot) {
          const nested = visit(node.shadowRoot);
          if (nested) return nested;
        }
      }
      return null;
    };
    return visit(document);
  })()`;

  return Effect.tryPromise({
    try: () => frame.executeJavaScript(script, false),
    catch: (cause) => new ContextMenuMediaPathLookupError({ cause }),
  }).pipe(
    Effect.map((raw) => (typeof raw === "string" && isLocalMediaFilePath(raw) ? raw : null)),
    Effect.timeoutOrElse({
      duration: LOOKUP_TIMEOUT,
      orElse: () => Effect.succeed(null),
    }),
    Effect.orElseSucceed(() => null),
  );
}
