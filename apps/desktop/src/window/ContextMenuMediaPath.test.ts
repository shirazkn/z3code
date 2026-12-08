import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import type * as Electron from "electron";
import { vi } from "vite-plus/test";

import { isLocalMediaFilePath, resolveContextMenuMediaPath } from "./ContextMenuMediaPath.ts";

describe("ContextMenuMediaPath", () => {
  it("accepts POSIX and Windows local paths and rejects asset URLs and relative strings", () => {
    assert.isTrue(isLocalMediaFilePath("/tmp/demo/chest.mp4"));
    assert.isTrue(isLocalMediaFilePath("C:\\Users\\demo\\chest.mp4"));
    assert.isFalse(isLocalMediaFilePath("/api/assets/abc?token=1"));
    assert.isFalse(isLocalMediaFilePath("//server/share/clip.mp4"));
    assert.isFalse(isLocalMediaFilePath("relative/clip.mp4"));
    assert.isFalse(isLocalMediaFilePath("/tmp/bad\nline.mp4"));
  });

  it.effect("queries frame by bounded srcURL signature and validates returned path", () =>
    Effect.gen(function* () {
      const largeDataUrl = `data:video/mp4;base64,${"A".repeat(4000)}END`;
      const executeJavaScript = vi.fn(
        async (_script: string, _userGesture?: boolean) => "/tmp/videos/chest.mp4",
      );
      const frame = {
        isDestroyed: () => false,
        executeJavaScript,
      } as unknown as Electron.WebFrameMain;

      const resolved = yield* resolveContextMenuMediaPath(frame, {
        mediaType: "video",
        srcURL: largeDataUrl,
      });
      assert.equal(resolved, "/tmp/videos/chest.mp4");
      assert.equal(executeJavaScript.mock.calls.length, 1);
      // Large data URI is never serialized verbatim into the injected lookup script.
      const script = executeJavaScript.mock.calls[0]?.[0] ?? "";
      assert.isBelow(script.length, 2000);
      assert.include(script, `"len":${largeDataUrl.length}`);
    }),
  );

  it.effect("rejects non-path strings returned by a subframe and skips non-media clicks", () =>
    Effect.gen(function* () {
      const executeJavaScript = vi.fn(
        async (_script: string, _userGesture?: boolean) => "https://example.com/clip.mp4",
      );
      const frame = {
        isDestroyed: () => false,
        executeJavaScript,
      } as unknown as Electron.WebFrameMain;

      assert.isNull(
        yield* resolveContextMenuMediaPath(frame, {
          mediaType: "video",
          srcURL: "data:video/mp4;base64,AAAA",
        }),
      );
      assert.isNull(
        yield* resolveContextMenuMediaPath(frame, {
          mediaType: "none",
          srcURL: "https://example.com",
        }),
      );
      assert.equal(executeJavaScript.mock.calls.length, 1);
    }),
  );
});
