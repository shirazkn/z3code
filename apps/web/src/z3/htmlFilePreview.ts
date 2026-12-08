import {
  FILE_PREVIEW_SCROLL_SCRIPT,
  htmlRenderTheme,
  type HtmlRenderTheme,
} from "@t3tools/shared/htmlRender";
import { EVENT_CODE_SHORTCUT_KEYS } from "@t3tools/shared/keybindings";
import { T3_CODE_DARK_THEME_COLORS } from "@t3tools/shared/themePalettes";

export const MAX_PREPARED_HTML_BYTES = 25 * 1024 * 1024;

// Extensions the stock server's `media-file` asset endpoint serves inline.
const LOCAL_MEDIA_EXTENSIONS = [
  "avif",
  "bmp",
  "gif",
  "heic",
  "heif",
  "ico",
  "jpeg",
  "jpg",
  "png",
  "svg",
  "tif",
  "tiff",
  "webp",
  "avi",
  "m4v",
  "mkv",
  "mov",
  "mp4",
  "ogv",
  "webm",
  "aac",
  "aiff",
  "flac",
  "m4a",
  "mp3",
  "oga",
  "ogg",
  "opus",
  "wav",
  "weba",
].join("|");

const T3_THEME_VARIABLES: ReadonlySet<string> = new Set(
  Object.keys(htmlRenderTheme(T3_CODE_DARK_THEME_COLORS, "dark").variables),
);

// Matches <style>, style=..., and <script> blocks linearly while skipping HTML comments.
const STYLE_OR_SCRIPT_SOURCE =
  /<!--[\s\S]*?(?:-->|$)|<(style|script)\b[^>]*(?:>|$)([\s\S]*?)(?:<\/\1\s*>|$)|\sstyle\s*=\s*(?:"([^"]*)(?:"|$)|'([^']*)(?:'|$)|([^\s>]+))/gi;
const CSS_VAR_DECL = /(?:^|[;{,\s])(--[a-z0-9-]+)\s*:/gi;
const CSS_VAR_USE = /\bvar\(\s*(--[a-z0-9-]+)\b/gi;

const ABSOLUTE_MEDIA_PREFIX = String.raw`(?:file:\/\/(?:localhost)?)?(?:\/(?!\/)|[a-z]:[\\/])`;
const ABSOLUTE_MEDIA_PATTERN = new RegExp(
  String.raw`(["'\x60])(${ABSOLUTE_MEDIA_PREFIX}(?:(?!\1)[^\r\n?#]){0,2048}?\.(?:${LOCAL_MEDIA_EXTENSIONS})(?:[?#](?:(?!\1)[^\r\n]){0,512})?)\1` +
    String.raw`|url\(\s*(${ABSOLUTE_MEDIA_PREFIX}[^\s"'\x60()?#]{0,2048}?\.(?:${LOCAL_MEDIA_EXTENSIONS})(?:[?#][^\s"'\x60()]{0,512})?)\s*\)`,
  "gid",
);

const RELATIVE_MEDIA_ATTR_PATTERN = /\b(?:src|poster|href)\s*=\s*(["'])([^"'<>`\r\n]{1,2048})\1/dgi;
const RELATIVE_MEDIA_CSS_URL_PATTERN = /url\(\s*(["']?)([^"'()\r\n]{1,2048})\1\s*\)/dgi;
const MEDIA_EXTENSION_SUFFIX = new RegExp(
  String.raw`\.(?:${LOCAL_MEDIA_EXTENSIONS})(?:[?#].*)?$`,
  "i",
);
const NON_RELATIVE_URL =
  /^(?:https?:|data:|blob:|javascript:|mailto:|about:|file:|\/\/|[/?#]|[a-z]:[\\/])/i;

const HOST_CONTEXT_CHANGED_METHOD = "ui/notifications/host-context-changed";
const OPEN_LINK_METHOD = "ui/open-link";
const SHORTCUTS_METHOD = "t3/notifications/shortcuts";
const KEY_DOWN_METHOD = "t3/notifications/keydown";
const OPEN_IMAGE_METHOD = "t3/notifications/open-image";
const FILE_PREVIEW_SCROLL_METHOD = "t3/notifications/file-preview-scroll";
const FILE_PREVIEW_RESTORE_SCROLL_METHOD = "t3/file-preview/restore-scroll";
const FILE_PREVIEW_SCROLL_RESTORED_METHOD = "t3/notifications/file-preview-scroll-restored";
const FILE_PREVIEW_MEDIA_CONTEXT_MENU_METHOD = "t3/notifications/file-preview-media-context-menu";

// Zero-specificity body defaults leave self-styled pages (`body { background: ... }`) intact
// with no light/dark border gutter around them, while themed pages inherit the active theme.
const FILE_PREVIEW_BASE_CSS =
  ":where(html){box-sizing:border-box;-webkit-font-smoothing:antialiased;-webkit-text-size-adjust:100%}" +
  ":where(body){margin:0;padding:12px 16px;background:var(--background);color:var(--foreground);font-family:var(--font-sans);font-size:14px;line-height:1.5}" +
  ":where(code,kbd,pre,samp){font-family:var(--font-mono)}" +
  ":where(:focus-visible){outline:2px solid var(--ring)}:focus-visible{outline-width:2px!important;outline-offset:-2px!important}" +
  ":where(img:not(a[href] img,button img)){cursor:zoom-in}";

const FILE_PREVIEW_BOOTSTRAP_SCRIPT = `(function(){var s=document.getElementById("t3-theme"),n=0;if(!s)return;var b=${JSON.stringify(FILE_PREVIEW_BASE_CSS)};function a(t){if(!t||typeof t!=="object"||!t.variables||typeof t.variables!=="object")return;var c=":root{color-scheme:"+(t.appearance==="light"?"light":"dark")+";";for(var k in t.variables){if(/^--[a-z0-9-]+$/.test(k))c+=k+":"+String(t.variables[k]).replace(/[;{}<>]/g,"")+";";}s.textContent=c+"}"+b;}window.addEventListener("message",function(e){var d=e.data,p=d&&d.params;if(e.source===window.parent&&d&&d.jsonrpc==="2.0"&&d.method===${JSON.stringify(HOST_CONTEXT_CHANGED_METHOD)}&&p&&p.styles)a({appearance:p.theme,variables:p.styles.variables});});document.addEventListener("click",function(e){var l=e.isTrusted?e.composedPath().find(function(t){return t&&t.matches&&t.matches("a[href]");}):null,u;if(!l)return;try{u=new URL(l.getAttribute("href"),document.baseURI);}catch(x){return;}if(!/^https?:$/.test(u.protocol)||u.href.split("#")[0]===location.href.split("#")[0])return;if(window.parent!==window){e.preventDefault();window.parent.postMessage({jsonrpc:"2.0",id:"t3-link-"+(++n),method:${JSON.stringify(OPEN_LINK_METHOD)},params:{url:u.href,metaKey:e.metaKey,ctrlKey:e.ctrlKey}},"*");}else{l.setAttribute("target","_blank");l.setAttribute("rel","noopener");}},true);document.addEventListener("click",function(e){var t=e.composedPath()[0],l=t&&t.closest?t.closest("label,a[href],button,input,select,textarea"):null,c=l&&l.tagName==="LABEL"?l.control:null;if(e.isTrusted&&c&&document.activeElement!==c)c.focus({preventScroll:true});},true);if(window.parent!==window){var f=0;addEventListener("scroll",function(){if(!f)f=requestAnimationFrame(function(){f=0;window.parent.postMessage({jsonrpc:"2.0",method:${JSON.stringify(FILE_PREVIEW_SCROLL_METHOD)},params:{x:scrollX,y:scrollY}},"*");});},{passive:true});addEventListener("message",function(e){var d=e.data,q=d&&d.params;if(e.source!==window.parent||!d||d.jsonrpc!=="2.0"||d.method!==${JSON.stringify(FILE_PREVIEW_RESTORE_SCROLL_METHOD)}||!q||typeof q.x!=="number"||typeof q.y!=="number")return;scrollTo({left:q.x,top:q.y,behavior:"instant"});window.parent.postMessage({jsonrpc:"2.0",method:${JSON.stringify(FILE_PREVIEW_SCROLL_RESTORED_METHOD)}},"*");});window.addEventListener("click",function(e){var t=e.composedPath()[0],u;if(!e.isTrusted||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!t||t.tagName!=="IMG"||t.closest("a[href],button"))return;u=t.currentSrc||t.src;if(u)setTimeout(function(){var g=[],i=-1;if(e.defaultPrevented)return;Array.prototype.forEach.call(document.images,function(m){var v=m.currentSrc||m.src;if(!v||m.closest("a[href],button")||(m!==t&&m.closest("[hidden]")))return;if(m===t)i=g.length;g.push({src:v,name:m.alt||m.title||""});});window.parent.postMessage({jsonrpc:"2.0",method:${JSON.stringify(OPEN_IMAGE_METHOD)},params:{src:u,name:t.alt||t.title||"",images:g,index:i}},"*");});});var K=[],B=[],C=${JSON.stringify(EVENT_CODE_SHORTCUT_KEYS)};window.addEventListener("message",function(e){var d=e.data,p=d&&d.params;if(e.source===window.parent&&d&&d.jsonrpc==="2.0"&&d.method===${JSON.stringify(SHORTCUTS_METHOD)}&&p&&Array.isArray(p.shortcuts)&&Array.isArray(p.blocked)){K=p.shortcuts;B=p.blocked;}});window.addEventListener("keydown",function(e){var t=e.composedPath()[0],c=e.code||"",l=e.key.toLowerCase(),x=/^[a-z]$/.test(l)?[l]:[l,/^Key[A-Z]$/.test(c)?c.slice(3).toLowerCase():"",l==="+"&&!e.shiftKey&&!e.altKey&&!/^Digit/.test(c)?"":C.hasOwnProperty(c)?C[c]:""],f,m=function(s){return s&&s.metaKey===e.metaKey&&s.ctrlKey===e.ctrlKey&&s.shiftKey===e.shiftKey&&s.altKey===e.altKey&&x.indexOf(s.key)>-1;};if(!e.isTrusted||e.isComposing||e.getModifierState("AltGraph")&&!/^[a-z0-9]$/i.test(e.key)||t&&(t.isContentEditable||/^(?:INPUT|TEXTAREA|SELECT)$/.test(t.tagName))||!K.some(m)||B.some(m))return;f=function(v){window.removeEventListener("keydown",f);if(v!==e||e.defaultPrevented)return;e.preventDefault();window.parent.postMessage({jsonrpc:"2.0",method:${JSON.stringify(KEY_DOWN_METHOD)},params:{key:e.key,code:e.code,metaKey:e.metaKey,ctrlKey:e.ctrlKey,shiftKey:e.shiftKey,altKey:e.altKey,repeat:e.repeat}},"*");};window.addEventListener("keydown",f);setTimeout(function(){window.removeEventListener("keydown",f);});},true);}})();`;

export interface LocalMediaReference {
  readonly start: number;
  readonly end: number;
  readonly filePath: string;
  readonly hash: string;
}

function safeDecodePercent(value: string): string {
  if (!/%[0-9a-f]{2}/iu.test(value)) return value;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function splitPathAndHash(raw: string): { readonly pathPart: string; readonly hash: string } {
  const hashIndex = raw.indexOf("#");
  const withoutHash = hashIndex === -1 ? raw : raw.slice(0, hashIndex);
  const hash = hashIndex === -1 ? "" : raw.slice(hashIndex);
  const queryIndex = withoutHash.indexOf("?");
  const pathPart = queryIndex === -1 ? withoutHash : withoutHash.slice(0, queryIndex);
  return { pathPart, hash };
}

function normalizeAbsoluteMediaPath(
  raw: string,
): { readonly filePath: string; readonly hash: string } | null {
  const { pathPart, hash } = splitPathAndHash(raw);
  let normalized = pathPart;
  if (/^file:\/\//i.test(normalized)) {
    const stripped = normalized.replace(/^file:\/\/(?:localhost)?/i, "");
    const decoded = safeDecodePercent(stripped);
    normalized = /^\/[a-z]:\//i.test(decoded) ? decoded.slice(1) : decoded;
  } else if (/^[a-z]:/i.test(normalized)) {
    normalized = normalized.replaceAll("\\\\", "\\");
  }
  if (normalized.startsWith("/api/assets/") || normalized.includes("${")) return null;
  return { filePath: normalized, hash };
}

function directoryOf(filePath: string): {
  readonly root: string;
  readonly segments: ReadonlyArray<string>;
  readonly sep: "/" | "\\";
} {
  const isWindows = /^[a-z]:[\\/]/i.test(filePath);
  const sep = isWindows && filePath.includes("\\") ? "\\" : "/";
  const normalized = filePath.replaceAll("\\", "/");
  const slash = normalized.lastIndexOf("/");
  const dir = slash <= 0 ? (isWindows ? normalized.slice(0, 2) : "/") : normalized.slice(0, slash);
  if (isWindows) {
    const root = dir.slice(0, 2);
    const rest = dir.slice(2).split("/").filter(Boolean);
    return { root, segments: rest, sep };
  }
  return { root: "/", segments: dir.split("/").filter(Boolean), sep };
}

function resolveRelativePath(baseFilePath: string, relativePath: string): string {
  const base = directoryOf(baseFilePath);
  const stack = [...base.segments];
  for (const segment of safeDecodePercent(relativePath).replaceAll("\\", "/").split("/")) {
    if (segment === "" || segment === ".") continue;
    if (segment === "..") {
      stack.pop();
      continue;
    }
    stack.push(segment);
  }
  if (base.root === "/") return `/${stack.join("/")}`;
  return `${base.root}${base.sep}${stack.join(base.sep)}`;
}

/** Reports whether the document references T3 `html_render` theme variables it does not define itself. */
export function usesUndefinedT3ThemeVariables(html: string): boolean {
  const declared = new Set<string>();
  const used = new Set<string>();
  for (const match of html.matchAll(STYLE_OR_SCRIPT_SOURCE)) {
    const block = match[2] ?? match[3] ?? match[4] ?? match[5];
    if (!block) continue;
    for (const decl of block.matchAll(CSS_VAR_DECL)) {
      if (decl[1]) declared.add(decl[1].toLowerCase());
    }
    for (const ref of block.matchAll(CSS_VAR_USE)) {
      const name = ref[1]?.toLowerCase();
      if (name && T3_THEME_VARIABLES.has(name)) used.add(name);
    }
  }
  for (const name of used) {
    if (!declared.has(name)) return true;
  }
  return false;
}

/** Finds local image/video/audio paths inside HTML attributes, CSS `url()`, and JS string literals. */
export function findLocalMediaReferences(
  html: string,
  options: { readonly baseFilePath: string; readonly includeRelative: boolean },
): ReadonlyArray<LocalMediaReference> {
  const refs: LocalMediaReference[] = [];
  for (const match of html.matchAll(ABSOLUTE_MEDIA_PATTERN)) {
    const span = match.indices?.[2] ?? match.indices?.[3];
    if (!span) continue;
    const parsed = normalizeAbsoluteMediaPath(html.slice(span[0], span[1]));
    if (!parsed) continue;
    refs.push({ start: span[0], end: span[1], filePath: parsed.filePath, hash: parsed.hash });
  }

  if (options.includeRelative) {
    const overlaps = (start: number, end: number) =>
      refs.some((existing) => start < existing.end && end > existing.start);
    const collectRelative = (pattern: RegExp) => {
      for (const match of html.matchAll(pattern)) {
        const span = match.indices?.[2];
        if (!span || overlaps(span[0], span[1])) continue;
        const raw = html.slice(span[0], span[1]).trim();
        if (
          raw.length === 0 ||
          NON_RELATIVE_URL.test(raw) ||
          raw.includes("${") ||
          raw.includes("{{") ||
          !MEDIA_EXTENSION_SUFFIX.test(raw)
        ) {
          continue;
        }
        const { pathPart, hash } = splitPathAndHash(raw);
        if (pathPart.length === 0) continue;
        refs.push({
          start: span[0],
          end: span[1],
          filePath: resolveRelativePath(options.baseFilePath, pathPart),
          hash,
        });
      }
    };
    collectRelative(RELATIVE_MEDIA_ATTR_PATTERN);
    collectRelative(RELATIVE_MEDIA_CSS_URL_PATTERN);
  }

  return refs.toSorted((left, right) => left.start - right.start);
}

/** Decides whether a file-previewed HTML document needs client-side theme/media preparation. */
export function shouldPrepareHtmlFilePreview(
  html: string,
  options: { readonly baseFilePath: string; readonly outsideWorkspace: boolean },
): boolean {
  if (usesUndefinedT3ThemeVariables(html)) return true;
  if (/<style\b[^>]*\bid\s*=\s*["']?t3-theme["']?/i.test(html)) return true;
  return (
    findLocalMediaReferences(html, {
      baseFilePath: options.baseFilePath,
      includeRelative: options.outsideWorkspace,
    }).length > 0
  );
}

/** Replaces matched local media spans with signed asset URLs, keeping unresolved paths unchanged. */
export function rewriteLocalMediaReferences(
  html: string,
  references: ReadonlyArray<LocalMediaReference>,
  resolvedUrls: ReadonlyMap<string, string>,
): string {
  if (references.length === 0 || resolvedUrls.size === 0) return html;
  const parts: string[] = [];
  let cursor = 0;
  for (const ref of references) {
    const resolved = resolvedUrls.get(ref.filePath);
    if (resolved === undefined || ref.start < cursor) continue;
    parts.push(html.slice(cursor, ref.start), `${resolved}${ref.hash}`);
    cursor = ref.end;
  }
  if (cursor === 0) return html;
  parts.push(html.slice(cursor));
  return parts.join("");
}

function sanitizeRootRule(theme: HtmlRenderTheme): string {
  const appearance = theme.appearance === "light" ? "light" : "dark";
  let css = `:root{color-scheme:${appearance};`;
  for (const [name, value] of Object.entries(theme.variables)) {
    if (/^--[a-z0-9-]+$/.test(name)) {
      css += `${name}:${String(value).replace(/[;{}<>]/g, "")};`;
    }
  }
  return `${css}}`;
}

// Blank inert content without shifting offsets so `<head>` matching skips comments/scripts/templates.
function blankNonMarkup(html: string): string {
  const scan = html.replace(
    /<!--[\s\S]*?(?:-->|$)|<(script|style|textarea|title|xmp|iframe|noembed|noframes|noscript)\b[\s\S]*?(?:<\/\1\s*>|$)|<plaintext\b[\s\S]*$/gi,
    (match) => " ".repeat(match.length),
  );
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  let at = 0;
  for (const match of scan.matchAll(/<(\/?)template(?:\s(?:[^"'<>]|"[^"]*"|'[^']*')*)?\/?>/gi)) {
    if (!match[1]) {
      if (depth++ === 0) start = match.index;
    } else if (depth > 0 && --depth === 0) {
      const end = match.index + match[0].length;
      parts.push(scan.slice(at, start), " ".repeat(end - start));
      at = end;
    }
  }
  if (depth > 0) {
    parts.push(scan.slice(at, start), " ".repeat(scan.length - start));
    at = scan.length;
  }
  parts.push(scan.slice(at));
  return parts.join("");
}

export interface FilePreviewMediaContextMenuRequest {
  readonly path: string;
  readonly clientX: number;
  readonly clientY: number;
}

/** Parses a media right-click message posted by a prepared right-panel HTML file preview. */
export function readFilePreviewMediaContextMenu(
  data: unknown,
): FilePreviewMediaContextMenuRequest | undefined {
  if (typeof data !== "object" || data === null) return undefined;
  const { jsonrpc, method, params } = data as Record<string, unknown>;
  if (jsonrpc !== "2.0" || method !== FILE_PREVIEW_MEDIA_CONTEXT_MENU_METHOD) return undefined;
  if (typeof params !== "object" || params === null) return undefined;
  const { path, clientX, clientY } = params as Record<string, unknown>;
  if (
    typeof path !== "string" ||
    path.length === 0 ||
    path.length > 4096 ||
    /[\r\n\0]/.test(path) ||
    typeof clientX !== "number" ||
    !Number.isFinite(clientX) ||
    typeof clientY !== "number" ||
    !Number.isFinite(clientY)
  ) {
    return undefined;
  }
  return { path, clientX, clientY };
}

function serializeMediaContextScript(
  mediaSourcePaths: ReadonlyMap<string, string> | undefined,
  customMediaContextMenu: boolean,
): string {
  const entries: Record<string, string> = {};
  if (mediaSourcePaths) {
    for (const [url, filePath] of mediaSourcePaths) {
      const cleanUrl = url.split("#", 1)[0];
      if (cleanUrl) entries[cleanUrl] = filePath;
    }
  }
  const mapJson = JSON.stringify(entries).replaceAll("<", "\\u003c");
  // Capture-phase listener tags right-clicked media with `data-path` before Electron's native menu
  // runs, and forwards a custom menu message when running in a plain web browser.
  return `(function(){var M=${mapJson},CM=${customMediaContextMenu ? "1" : "0"};document.addEventListener("contextmenu",function(e){var t=e.composedPath()[0],el=t&&t.closest?t.closest("video,audio,img"):null;if(!el)return;var p=el.getAttribute("data-path")||el.getAttribute("data-source-path")||el.getAttribute("data-file-path")||"";if(!p){var src=(el.currentSrc||el.getAttribute("src")||"").split("#")[0];p=M[src]||"";if(!p&&el.tagName!=="IMG"){var ss=el.querySelectorAll("source");for(var i=0;i<ss.length&&!p;i++){var u=(ss[i].src||ss[i].getAttribute("src")||"").split("#")[0];p=ss[i].getAttribute("data-path")||M[u]||"";}}}if(!p)return;el.setAttribute("data-path",p);if(CM&&window.parent!==window){e.preventDefault();window.parent.postMessage({jsonrpc:"2.0",method:${JSON.stringify(FILE_PREVIEW_MEDIA_CONTEXT_MENU_METHOD)},params:{path:p,clientX:e.clientX,clientY:e.clientY}},"*");}},true);})();`;
}

/** Injects active T3 theme variables, native image zoom, media copy-path, shortcut forwarding, and scroll sync. */
export function injectHtmlFilePreviewBootstrap(
  html: string,
  theme: HtmlRenderTheme,
  options?: {
    readonly mediaSourcePaths?: ReadonlyMap<string, string>;
    readonly customMediaContextMenu?: boolean;
  },
): string {
  const mediaScript = serializeMediaContextScript(
    options?.mediaSourcePaths,
    options?.customMediaContextMenu ?? false,
  );
  const stripped = html.endsWith(FILE_PREVIEW_SCROLL_SCRIPT)
    ? html.slice(0, -FILE_PREVIEW_SCROLL_SCRIPT.length)
    : html;
  if (/<style\b[^>]*\bid\s*=\s*["']?t3-theme["']?/i.test(stripped)) {
    return `${stripped}<script>${mediaScript}</script>${FILE_PREVIEW_SCROLL_SCRIPT}`;
  }
  const scan = blankNonMarkup(stripped);
  const markup = [
    /<meta\s[^<>]*charset/i.test(scan.slice(0, 4096)) ? "" : '<meta charset="utf-8">',
    /<meta\s(?:[^"'<>]|"[^"]*"|'[^']*')*name\s*=\s*["']?viewport/i.test(scan)
      ? ""
      : '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<style id="t3-theme">${sanitizeRootRule(theme)}${FILE_PREVIEW_BASE_CSS}</style>`,
    `<script>${FILE_PREVIEW_BOOTSTRAP_SCRIPT}${mediaScript}</script>`,
  ].join("");
  const headOpen = /<head(?:\s(?:[^"'<>]|"[^"]*"|'[^']*')*)?>/i.exec(scan);
  if (headOpen) {
    const at = headOpen.index + headOpen[0].length;
    return stripped.slice(0, at) + markup + stripped.slice(at);
  }
  const htmlOpen = /<html(?:\s(?:[^"'<>]|"[^"]*"|'[^']*')*)?>/i.exec(scan);
  if (htmlOpen) {
    const at = htmlOpen.index + htmlOpen[0].length;
    return `${stripped.slice(0, at)}<head>${markup}</head>${stripped.slice(at)}`;
  }
  const doctype = /^\s*<!doctype[^>]*>/i.exec(stripped);
  if (doctype) {
    const at = doctype[0].length;
    return `${stripped.slice(0, at)}<head>${markup}</head>${stripped.slice(at)}`;
  }
  return `<!doctype html><head>${markup}</head>${stripped}`;
}

/** Reads an HTTP response body as UTF-8 text, aborting early if it exceeds `maxBytes`. */
export async function readBoundedResponseText(
  response: Response,
  maxBytes: number = MAX_PREPARED_HTML_BYTES,
): Promise<string | null> {
  const headerLength = Number(response.headers.get("content-length"));
  if (Number.isFinite(headerLength) && headerLength > maxBytes) {
    await response.body?.cancel().catch(() => undefined);
    return null;
  }
  if (!response.body) {
    const text = await response.text();
    return new TextEncoder().encode(text).byteLength <= maxBytes ? text : null;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel().catch(() => undefined);
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder("utf-8").decode(combined);
}
