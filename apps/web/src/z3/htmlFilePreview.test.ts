import { FILE_PREVIEW_SCROLL_SCRIPT, htmlRenderTheme } from "@t3tools/shared/htmlRender";
import {
  T3_CODE_DARK_THEME_COLORS,
  T3_CODE_LIGHT_THEME_COLORS,
} from "@t3tools/shared/themePalettes";
import { describe, expect, it } from "vite-plus/test";

import {
  findLocalMediaReferences,
  injectHtmlFilePreviewBootstrap,
  readBoundedResponseText,
  readFilePreviewMediaContextMenu,
  rewriteLocalMediaReferences,
  shouldPrepareHtmlFilePreview,
  usesUndefinedT3ThemeVariables,
} from "./htmlFilePreview";

describe("usesUndefinedT3ThemeVariables", () => {
  it("detects T3 theme variables that the page does not define itself", () => {
    const html = `<!doctype html><html><head><style>
      body { color: var(--foreground, #e6edf3); }
      .toolbar { background: var(--card, rgba(20,24,30,0.94)); }
    </style></head><body>hi</body></html>`;
    expect(usesUndefinedT3ThemeVariables(html)).toBe(true);
  });

  it("returns false when the page declares all overlapping variables itself", () => {
    const html = `<!doctype html><html><head><style>
      :root { --bg: #0f1115; --border: #282d38; --muted: #98a2b3; --accent: #6ea8fe; }
      body { background: var(--bg); border: 1px solid var(--border); color: var(--muted); }
      a { color: var(--accent); }
    </style></head><body>hi</body></html>`;
    expect(usesUndefinedT3ThemeVariables(html)).toBe(false);
  });

  it("ignores HTML comments and non-T3 variables", () => {
    const html = `<!doctype html><html><head>
      <!-- <style>body { color: var(--foreground); }</style> -->
      <style>body { color: var(--custom-ink, black); }</style>
    </head><body>hi</body></html>`;
    expect(usesUndefinedT3ThemeVariables(html)).toBe(false);
  });
});

describe("findLocalMediaReferences", () => {
  it("extracts absolute paths, file:// URIs, JS string literals, and CSS url()", () => {
    const html = [
      `<img src="/home/alice/renders/shot.jpg?v=2">`,
      `<img src="file:///home/alice/my%20shots/a.png#icon">`,
      `<video src="/home/alice/clip.mp4" poster="/home/alice/thumb.webp"></video>`,
      `<style>.bg { background: url(/home/alice/bg.avif); }</style>`,
      `<script>const imgs = ["/home/alice/js_img.jpg", "/api/assets/tok/skip.png", "https://example.com/r.png", "data:image/png;base64,AAA", "//cdn.example.com/a.png"];</script>`,
    ].join("\n");

    const refs = findLocalMediaReferences(html, {
      baseFilePath: "/home/alice/report.html",
      includeRelative: false,
    });
    expect(refs.map((ref) => ({ filePath: ref.filePath, hash: ref.hash }))).toEqual([
      { filePath: "/home/alice/renders/shot.jpg", hash: "" },
      { filePath: "/home/alice/my shots/a.png", hash: "#icon" },
      { filePath: "/home/alice/clip.mp4", hash: "" },
      { filePath: "/home/alice/thumb.webp", hash: "" },
      { filePath: "/home/alice/bg.avif", hash: "" },
      { filePath: "/home/alice/js_img.jpg", hash: "" },
    ]);
  });

  it("resolves relative media paths only when includeRelative is true", () => {
    const html = [
      `<img src="renders/a.jpg">`,
      `<img src="./sub/../b.png">`,
      `<style>.card { background: url("../shared/bg.webp"); }</style>`,
      `<a href="other.html">link</a>`,
      `<img src="data:image/png;base64,iVBOR">`,
    ].join("\n");

    expect(
      findLocalMediaReferences(html, {
        baseFilePath: "/home/alice/artifacts/thread/report.html",
        includeRelative: false,
      }),
    ).toEqual([]);

    const refs = findLocalMediaReferences(html, {
      baseFilePath: "/home/alice/artifacts/thread/report.html",
      includeRelative: true,
    });
    expect(refs.map((ref) => ref.filePath)).toEqual([
      "/home/alice/artifacts/thread/renders/a.jpg",
      "/home/alice/artifacts/thread/b.png",
      "/home/alice/artifacts/shared/bg.webp",
    ]);
  });
});

describe("shouldPrepareHtmlFilePreview", () => {
  it("prepares T3-themed and local-media pages, while leaving standalone workspace sites raw", () => {
    const standaloneWorkspace = `<!doctype html><html><head><link rel="stylesheet" href="./app.css"></head><body><img src="./logo.png"><script src="./app.js"></script></body></html>`;
    expect(
      shouldPrepareHtmlFilePreview(standaloneWorkspace, {
        baseFilePath: "/repo/dist/index.html",
        outsideWorkspace: false,
      }),
    ).toBe(false);
    expect(
      shouldPrepareHtmlFilePreview(standaloneWorkspace, {
        baseFilePath: "/home/alice/.cache/t3-artifacts/t1/index.html",
        outsideWorkspace: true,
      }),
    ).toBe(true);

    const selfStyledDataPage = `<!doctype html><html><head><style>:root{--bg:#111;--border:#333}body{background:var(--bg);border:1px solid var(--border)}</style></head><body><img src="data:image/png;base64,AAA"></body></html>`;
    expect(
      shouldPrepareHtmlFilePreview(selfStyledDataPage, {
        baseFilePath: "/home/alice/.cache/t3-artifacts/t1/report.html",
        outsideWorkspace: true,
      }),
    ).toBe(false);

    const themedPage = `<!doctype html><html><head><style>body{color:var(--foreground,#eee)}</style></head><body>hi</body></html>`;
    expect(
      shouldPrepareHtmlFilePreview(themedPage, {
        baseFilePath: "/repo/report.html",
        outsideWorkspace: false,
      }),
    ).toBe(true);
  });
});

describe("rewriteLocalMediaReferences", () => {
  it("rewrites only resolved paths and preserves fragments", () => {
    const html = `<img src="/a/one.jpg"><img src="/a/missing.jpg"><img src="/a/two.svg#badge">`;
    const refs = findLocalMediaReferences(html, {
      baseFilePath: "/a/index.html",
      includeRelative: false,
    });
    const urls = new Map([
      ["/a/one.jpg", "https://t3.example/api/assets/t1/one.jpg"],
      ["/a/two.svg", "https://t3.example/api/assets/t2/two.svg"],
    ]);
    expect(rewriteLocalMediaReferences(html, refs, urls)).toBe(
      `<img src="https://t3.example/api/assets/t1/one.jpg"><img src="/a/missing.jpg"><img src="https://t3.example/api/assets/t2/two.svg#badge">`,
    );
  });
});

describe("injectHtmlFilePreviewBootstrap", () => {
  it("injects active theme variables before page styles and strips trailing server scroll script", () => {
    const light = htmlRenderTheme(T3_CODE_LIGHT_THEME_COLORS, "light");
    const raw = `<!doctype html><html><head><style>body{color:var(--foreground,#eee)}</style></head><body>ok</body></html>${FILE_PREVIEW_SCROLL_SCRIPT}`;
    const injected = injectHtmlFilePreviewBootstrap(raw, light);
    const themeIndex = injected.indexOf('<style id="t3-theme">');
    const pageStyleIndex = injected.indexOf("<style>body{color:var(--foreground,#eee)}</style>");
    expect(themeIndex).toBeGreaterThan(-1);
    expect(themeIndex).toBeLessThan(pageStyleIndex);
    expect(injected).toContain(`color-scheme:light;`);
    expect(injected).toContain(`--foreground:${light.variables["--foreground"]};`);
    expect(injected).toContain(":where(body){");
    expect(injected.endsWith(FILE_PREVIEW_SCROLL_SCRIPT)).toBe(false);
  });

  it("does not inject inside commented or template <head> tags", () => {
    const dark = htmlRenderTheme(T3_CODE_DARK_THEME_COLORS, "dark");
    const raw = `<!doctype html><!-- <head>fake</head> --><html><head><title>Real</title></head><body>ok</body></html>`;
    const injected = injectHtmlFilePreviewBootstrap(raw, dark);
    expect(injected.indexOf('<style id="t3-theme">')).toBeGreaterThan(
      injected.indexOf("<!-- <head>fake</head> -->"),
    );
  });

  it("keeps an existing t3-theme style without duplicating bootstrap", () => {
    const dark = htmlRenderTheme(T3_CODE_DARK_THEME_COLORS, "dark");
    const raw = `<!doctype html><html><head><style id="t3-theme">:root{}</style></head><body>ok</body></html>`;
    const injected = injectHtmlFilePreviewBootstrap(raw, dark);
    expect(injected.match(/id="t3-theme"/g)).toHaveLength(1);
    expect(injected.endsWith(FILE_PREVIEW_SCROLL_SCRIPT)).toBe(true);
  });

  it("embeds rewritten media source paths safely and parses media context-menu messages", () => {
    const dark = htmlRenderTheme(T3_CODE_DARK_THEME_COLORS, "dark");
    const injected = injectHtmlFilePreviewBootstrap(
      `<!doctype html><html><head></head><body><video src="https://t3.example/api/assets/t1/clip.mp4"></video></body></html>`,
      dark,
      {
        mediaSourcePaths: new Map([
          ["https://t3.example/api/assets/t1/clip.mp4#t=2", "/tmp/demo/</script>clip.mp4"],
        ]),
        customMediaContextMenu: true,
      },
    );
    expect(injected).toContain("https://t3.example/api/assets/t1/clip.mp4");
    expect(injected).not.toContain("</script>clip.mp4");
    expect(injected).toContain("\\u003c/script>clip.mp4");

    expect(
      readFilePreviewMediaContextMenu({
        jsonrpc: "2.0",
        method: "t3/notifications/file-preview-media-context-menu",
        params: { path: "/tmp/demo/clip.mp4", clientX: 40, clientY: 80 },
      }),
    ).toEqual({ path: "/tmp/demo/clip.mp4", clientX: 40, clientY: 80 });
    expect(
      readFilePreviewMediaContextMenu({
        jsonrpc: "2.0",
        method: "t3/notifications/file-preview-media-context-menu",
        params: { path: "/tmp/bad\nclip.mp4", clientX: 40, clientY: 80 },
      }),
    ).toBeUndefined();
  });
});

describe("readBoundedResponseText", () => {
  it("returns UTF-8 text within limit and null when content-length or stream exceeds maxBytes", async () => {
    expect(await readBoundedResponseText(new Response("hello world"), 32)).toBe("hello world");
    expect(
      await readBoundedResponseText(
        new Response("x".repeat(40), { headers: { "content-length": "40" } }),
        32,
      ),
    ).toBeNull();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("0123456789"));
        controller.enqueue(new TextEncoder().encode("0123456789"));
        controller.close();
      },
    });
    expect(await readBoundedResponseText(new Response(stream), 15)).toBeNull();
  });
});
