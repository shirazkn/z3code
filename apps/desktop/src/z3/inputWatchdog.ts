import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import type * as Electron from "electron";

// electron/electron#56084: on macOS the browser can keep forwarding input that never reaches the
// renderer, while the page stays healthy; only a reload recovers. This detects that and reloads.
// TODO: a workaround. Delete it once Electron fixes #56084 upstream (browser-side input forwarding).

const COUNTER = "window.__z3InputSeen ?? -1";
const INSTALL = `(() => {
  if (window.__z3InputSeen !== undefined) return;
  window.__z3InputSeen = 0;
  for (const type of ["pointerdown", "pointermove", "keydown"]) {
    addEventListener(type, (event) => { if (event.isTrusted) window.__z3InputSeen++; }, true);
  }
})()`;
// Real input reaches the page within a frame or two; a second covers a busy main thread.
const SETTLE = "1 second";
const RELOAD_COOLDOWN_MS = 30_000;
// Reloads in a row with no input reaching the page in between; then it stops, so it cannot loop.
const MAX_RELOADS = 3;
// A page busy for longer than both waits also looks stuck; a second stuck check in a row rules it out.
const MISSES_TO_RELOAD = 2;
const TRIGGERS = new Set(["mouseDown", "rawKeyDown", "keyDown"]);

export function installInputWatchdog(
  window: Electron.BrowserWindow,
  runFork: (effect: Effect.Effect<void>) => unknown,
): void {
  const contents = window.webContents;
  let checking = false;
  let lastReloadAt = 0;
  let reloads = 0;
  let misses = 0;
  const seen = Effect.promise(() => contents.executeJavaScript(COUNTER)).pipe(Effect.map(Number));

  const check = Effect.gen(function* () {
    const before = yield* seen;
    yield* Effect.sleep(SETTLE);
    if (window.isDestroyed()) return;
    const after = yield* seen;
    if (after > before) {
      reloads = 0;
      misses = 0;
      return;
    }
    // The input may have gone to an iframe, which the counter cannot see: probe with a move over
    // the window's top-left corner, which is host content.
    contents.sendInputEvent({ type: "mouseMove", x: 2, y: 2 });
    yield* Effect.sleep(SETTLE);
    if (window.isDestroyed()) return;
    const probed = yield* seen;
    if (probed > after) {
      reloads = 0;
      misses = 0;
      return;
    }
    misses += 1;
    if (misses < MISSES_TO_RELOAD) {
      yield* Effect.logWarning(
        `[z3] input does not reach the page (counter ${probed}); ${misses}/${MISSES_TO_RELOAD} misses, no reload yet`,
      );
      return;
    }
    misses = 0;
    const now = yield* Clock.currentTimeMillis;
    const sinceReload = now - lastReloadAt;
    if (sinceReload < RELOAD_COOLDOWN_MS || reloads >= MAX_RELOADS) {
      yield* Effect.logWarning(
        `[z3] input does not reach the page (counter ${probed}); no reload: ${reloads}/${MAX_RELOADS} reloads, last ${Math.round(sinceReload / 1000)}s ago`,
      );
      return;
    }
    reloads += 1;
    lastReloadAt = now;
    yield* Effect.logWarning(
      `[z3] input does not reach the page (counter ${probed}); reloading (${reloads}/${MAX_RELOADS})`,
    );
    contents.reload();
  }).pipe(
    Effect.catchCause((cause) => Effect.logWarning("[z3] input watchdog check failed", cause)),
    Effect.ensuring(
      Effect.sync(() => {
        checking = false;
      }),
    ),
  );

  contents.on("did-finish-load", () => {
    runFork(
      Effect.promise(() => contents.executeJavaScript(INSTALL)).pipe(
        Effect.catchCause((cause) => Effect.logWarning("[z3] input watchdog not installed", cause)),
        Effect.asVoid,
      ),
    );
  });
  contents.on("input-event", (_event, input) => {
    if (checking || !TRIGGERS.has(input.type)) return;
    checking = true;
    runFork(check);
  });
}
