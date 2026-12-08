import { resolveAssetUrl } from "@t3tools/client-runtime/state/assets";
import { executeAtomQuery } from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId, ScopedThreadRef } from "@t3tools/contracts";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { workspaceAssetResource } from "../components/files/filePreviewMode";
import { isElectron } from "../env";
import { useHtmlRenderTheme } from "../hooks/useHtmlRenderTheme";
import { appAtomRegistry } from "../rpc/atomRegistry";
import { assetEnvironment } from "../state/assets";
import { usePreparedConnection } from "../state/session";
import {
  findLocalMediaReferences,
  injectHtmlFilePreviewBootstrap,
  MAX_PREPARED_HTML_BYTES,
  readBoundedResponseText,
  rewriteLocalMediaReferences,
  shouldPrepareHtmlFilePreview,
} from "./htmlFilePreview";

export type PreparedHtmlFileState =
  | { readonly kind: "loading" }
  | { readonly kind: "raw"; readonly documentKey: string }
  | { readonly kind: "prepared"; readonly documentKey: string; readonly srcDoc: string };

/** Prepares file-previewed HTML that uses T3 theme tokens or local media paths against stock servers. */
export function usePreparedHtmlFilePreview({
  enabled,
  environmentId,
  threadRef,
  draft,
  workspaceRoot,
  absolutePath,
  outsideWorkspace,
  url,
  documentId,
  documentKey,
}: {
  readonly enabled: boolean;
  readonly environmentId: EnvironmentId;
  readonly threadRef: ScopedThreadRef;
  readonly draft: boolean;
  readonly workspaceRoot: string;
  readonly absolutePath: string;
  readonly outsideWorkspace: boolean;
  readonly url: string | null;
  readonly documentId: string;
  readonly documentKey: string;
}): PreparedHtmlFileState {
  const theme = useHtmlRenderTheme();
  const readInitialTheme = useEffectEvent(() => theme);
  const connection = usePreparedConnection(environmentId);
  const httpBaseUrl = connection._tag === "Some" ? connection.value.httpBaseUrl : null;

  const [state, setState] = useState<
    (PreparedHtmlFileState & { readonly documentId: string }) | null
  >(null);
  const previousKeyRef = useRef<{ readonly documentId: string; readonly key: string } | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- fetches the HTML file and mints signed media URLs for its local references
  useEffect(() => {
    if (!enabled || url === null) return;
    const controller = new AbortController();
    const isReload =
      previousKeyRef.current !== null &&
      previousKeyRef.current.documentId === documentId &&
      previousKeyRef.current.key !== documentKey;
    previousKeyRef.current = { documentId, key: documentKey };

    void (async () => {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!response.ok) {
          console.info("[z3] HTML file preview fetch returned non-OK; using raw frame", {
            status: response.status,
            path: absolutePath,
          });
          setState({ kind: "raw", documentId, documentKey });
          return;
        }
        const rawHtml = await readBoundedResponseText(response, MAX_PREPARED_HTML_BYTES);
        if (controller.signal.aborted) return;
        if (rawHtml === null) {
          console.info("[z3] HTML file preview exceeded size cap; using raw frame", {
            path: absolutePath,
          });
          setState({ kind: "raw", documentId, documentKey });
          return;
        }
        if (
          !shouldPrepareHtmlFilePreview(rawHtml, { baseFilePath: absolutePath, outsideWorkspace })
        ) {
          setState({ kind: "raw", documentId, documentKey });
          return;
        }

        // Once rendered as srcDoc, relative media paths cannot resolve against about:srcdoc,
        // so rewrite both absolute and relative local media paths to signed asset URLs.
        const references = findLocalMediaReferences(rawHtml, {
          baseFilePath: absolutePath,
          includeRelative: true,
        });
        const uniquePaths = Array.from(new Set(references.map((ref) => ref.filePath)));
        const resolvedUrls = new Map<string, string>();
        if (uniquePaths.length > 0 && httpBaseUrl !== null) {
          await Promise.all(
            uniquePaths.map(async (filePath) => {
              const resource = workspaceAssetResource({
                kind: "media-file",
                threadRef,
                draft,
                workspaceRoot,
                absolutePath: filePath,
              });
              const result = await executeAtomQuery(
                appAtomRegistry,
                assetEnvironment.createUrl({ environmentId, input: { resource } }),
                {
                  refresh: isReload,
                  reportFailure: false,
                  reportDefect: false,
                  signal: controller.signal,
                },
              );
              if (controller.signal.aborted || result._tag !== "Success") return;
              const resolved = resolveAssetUrl(httpBaseUrl, result.value.relativeUrl);
              if (resolved !== null) resolvedUrls.set(filePath, resolved);
            }),
          );
        }
        if (controller.signal.aborted) return;

        const rewritten = rewriteLocalMediaReferences(rawHtml, references, resolvedUrls);
        const mediaSourcePaths = new Map<string, string>();
        for (const [filePath, resolved] of resolvedUrls) {
          mediaSourcePaths.set(resolved, filePath);
        }
        const prepared = injectHtmlFilePreviewBootstrap(rewritten, readInitialTheme(), {
          mediaSourcePaths,
          customMediaContextMenu: !isElectron,
        });
        setState({ kind: "prepared", documentId, documentKey, srcDoc: prepared });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.info("[z3] HTML file preview preparation failed; falling back to raw frame", {
          path: absolutePath,
          error,
        });
        setState({ kind: "raw", documentId, documentKey });
      }
    })();

    return () => {
      controller.abort();
    };
  }, [
    enabled,
    environmentId,
    threadRef,
    draft,
    workspaceRoot,
    absolutePath,
    outsideWorkspace,
    url,
    documentId,
    documentKey,
    httpBaseUrl,
  ]);

  if (!enabled || url === null) return { kind: "raw", documentKey };
  if (state === null || state.documentId !== documentId) return { kind: "loading" };
  return state;
}
