import { useAtomValue } from "@effect/atom-react";
import {
  type KeybindingCommand,
  type KeybindingShortcut,
  MODEL_PICKER_JUMP_KEYBINDING_COMMANDS,
  type ScopedThreadRef,
  THREAD_JUMP_KEYBINDING_COMMANDS,
} from "@t3tools/contracts";
import {
  type FilePreviewScroll,
  filePreviewRestoreScrollMessage,
  isFilePreviewScrollRestored,
  readFilePreviewScroll,
  type HtmlRenderShortcut,
  htmlRenderShortcutsMessage,
  HTML_RENDER_CONTAIN_SCROLL_FRAGMENT,
  htmlRenderThemeFragment,
  htmlRenderThemeMessage,
  htmlRenderResult,
  readHtmlRenderContentHeight,
  readHtmlRenderImageRequest,
  readHtmlRenderKeyDown,
  readHtmlRenderLinkRequest,
} from "@t3tools/shared/htmlRender";
import {
  isMacPlatform,
  matchesKeybindingShortcut,
  normalizeEventKey,
} from "@t3tools/shared/keybindings";
import { msg } from "gt-react";
import {
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { isElectron } from "~/env";
import { FileSurfaceLoading } from "./fileSurfaceChrome";
import type { PdfViewState } from "./PdfViewer";

import { useOpenLink } from "~/browser/useOpenLink";
import { ExpandedImageDialog } from "~/components/chat/ExpandedImageDialog";
import type { ExpandedImagePreview } from "~/components/chat/ExpandedImagePreview";
import { useHtmlRenderTheme } from "~/hooks/useHtmlRenderTheme";
import { writeTextToClipboard } from "~/hooks/useCopyToClipboard";
import { m } from "~/i18n/messages";
import { shortcutConflictKey } from "~/keybindings";
import { useOpenIssueLink } from "~/lib/openIssueLink";
import { useOpenChangeRequestLink } from "~/lib/openPullRequestLink";
import { readLocalApi } from "~/localApi";
import { cn } from "~/lib/utils";
import { primaryServerKeybindingsAtom, serverEnvironment } from "~/state/server";
import { OWN_KEYS } from "~/z3/embedFocus";
import { readFilePreviewMediaContextMenu } from "~/z3/htmlFilePreview";
import { embedShortcuts } from "~/z3/keymap";
import { useZ3Store } from "~/z3/store";

/**
 * The page reports the keys, and a page script can report any key it likes,
 * so only commands that change what the reader sees are here, never one that
 * changes a thread.
 */
const HTML_RENDER_SHORTCUT_COMMANDS: ReadonlySet<KeybindingCommand> = new Set([
  "commandPalette.toggle",
  "filePicker.toggle",
  "projectSearch.toggle",
  "chat.find",
  "sidebar.toggle",
  "rightPanel.toggle",
  "rightPanel.toggleMaximized",
  "threadPanel.toggle",
  "terminal.toggle",
  "preview.toggle",
  "navigation.back",
  "navigation.forward",
  "thread.previous",
  "thread.next",
  ...THREAD_JUMP_KEYBINDING_COMMANDS,
  ...MODEL_PICKER_JUMP_KEYBINDING_COMMANDS,
]);

export const isPdfPreviewFile = (path: string): boolean => /\.pdf$/i.test(path);

const PdfViewer = lazy(() => import("./PdfViewer"));

// The document stays mounted while each revision gets a fresh PDF.js document.
function PdfDocument(props: {
  src: string;
  title: string;
  documentKey: string;
  isLocalFile: boolean;
  threadRef: ScopedThreadRef | undefined;
  actions?: ReactNode;
}) {
  const [view, setView] = useState<PdfViewState>({ page: 0, offset: 0, zoom: null, left: 0 });
  return (
    <PdfDocumentRevision
      key={props.documentKey}
      src={props.src}
      title={props.title}
      isLocalFile={props.isLocalFile}
      positionKey={props.documentKey}
      initialView={view}
      onViewChange={setView}
      threadRef={props.threadRef}
      actions={props.actions}
    />
  );
}

// Keep signed URL renewals from reloading the same revision.
function PdfDocumentRevision(props: {
  src: string;
  title: string;
  isLocalFile: boolean;
  positionKey: string;
  initialView: PdfViewState;
  onViewChange: (view: PdfViewState) => void;
  threadRef: ScopedThreadRef | undefined;
  actions?: ReactNode;
}) {
  const [src] = useState(props.src);
  const openLink = useOpenLink(props.threadRef);
  // The Electron shell does not enable PDF plugins. WebKit embeds on iOS
  // expose only the first page, even when pdfViewerEnabled reports support.
  const native =
    props.isLocalFile &&
    !isElectron &&
    navigator.pdfViewerEnabled &&
    !/iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !(navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  return native ? (
    // oxlint-disable-next-line react/iframe-missing-sandbox -- Chromium's PDF plugin requires an unsandboxed frame; src is an exact-file asset grant.
    <iframe
      src={`${src.split("#", 1)[0]}#navpanes=0&view=FitH`}
      title={props.title}
      className="block h-full min-h-0 w-full flex-1 border-0 bg-white"
    />
  ) : (
    <Suspense fallback={<FileSurfaceLoading />}>
      <PdfViewer
        src={props.src}
        title={props.title}
        isLocalFile={props.isLocalFile}
        positionKey={props.positionKey}
        initialView={props.initialView}
        onViewChange={props.onViewChange}
        onOpenLink={(url, event) => {
          void openLink(url, { event }).catch((cause: unknown) => console.error(cause));
        }}
        actions={props.actions}
      />
    </Suspense>
  );
}

/**
 * HTML runs in a sandboxed frame with an opaque origin, so a page cannot reach
 * the app's session or storage. PDFs use a native viewer or the lazy PDF.js fallback.
 */
export function BrowserDocumentFrame(props: {
  readonly src: string;
  readonly srcDoc?: string | undefined;
  readonly title: string;
  readonly pdf: boolean;
  readonly isLocalFile?: boolean;
  readonly htmlRender?: boolean;
  readonly threadRef?: ScopedThreadRef | undefined;
  /** Stable resource identity and revision; defaults to src for callers that reload on URL changes. */
  readonly documentKey?: string | undefined;
  /** Resource identity without its revision, so PDF reloads can retain the reading position. */
  readonly documentId?: string | undefined;
  /** Toolbar actions for the in-app PDF viewer; Chromium's own viewer brings its own. */
  readonly pdfActions?: ReactNode;
}) {
  const key = props.documentKey ?? props.src;
  return props.pdf ? (
    <PdfDocument
      key={props.documentId ?? key}
      documentKey={key}
      isLocalFile={props.isLocalFile === true || props.src.startsWith("blob:")}
      src={props.src}
      title={props.title}
      threadRef={props.threadRef}
      actions={props.pdfActions}
    />
  ) : props.htmlRender ? (
    <HtmlRenderDocument
      key={key}
      src={props.src}
      title={props.title}
      threadRef={props.threadRef}
      className="min-h-0 flex-1"
    />
  ) : props.srcDoc !== undefined ? (
    <PreparedHtmlFileDocument
      key={props.documentId ?? key}
      documentKey={key}
      srcDoc={props.srcDoc}
      title={props.title}
      threadRef={props.threadRef}
    />
  ) : (
    <FileDocument
      key={props.documentId ?? key}
      documentKey={key}
      src={props.src}
      title={props.title}
    />
  );
}

interface FileDocumentRevision {
  readonly key: string;
  readonly src: string;
}

interface FileDocumentFrames {
  readonly shown: FileDocumentRevision;
  readonly next: FileDocumentRevision | null;
}

// Identity, not key, so a late load from a replaced frame cannot uncover a newer unloaded one.
const showRevision =
  (next: FileDocumentRevision) =>
  (current: FileDocumentFrames): FileDocumentFrames =>
    current.next === next ? { shown: next, next: null } : current;

// A page whose load never fires (a stalled subresource) must not pin the previous revision.
const FILE_DOCUMENT_SWAP_TIMEOUT_MS = 5_000;

// URL renewals keep a revision's first URL, so they do not discard form input or scroll. A new
// revision loads beneath the page on screen, takes its scroll position and replaces it once
// painted, so no blank frame shows and the reader keeps their place.
function FileDocument(props: {
  readonly documentKey: string;
  readonly src: string;
  readonly title: string;
}) {
  const [frames, setFrames] = useState<FileDocumentFrames>(() => ({
    shown: { key: props.documentKey, src: props.src },
    next: null,
  }));
  if ((frames.next ?? frames.shown).key !== props.documentKey) {
    setFrames({
      shown: frames.shown,
      next:
        frames.shown.key === props.documentKey ? null : { key: props.documentKey, src: props.src },
    });
  }
  const { next } = frames;
  const shownFrame = useRef<HTMLIFrameElement>(null);
  const nextFrame = useRef<HTMLIFrameElement>(null);
  // The page reports its scroll position (see FILE_PREVIEW_SCROLL_SCRIPT); the next revision
  // scrolls there before it is uncovered.
  const scroll = useRef<FilePreviewScroll | null>(null);
  // Two frames let the browser paint the incoming page before it is uncovered.
  const reveal = (revision: FileDocumentRevision) =>
    requestAnimationFrame(() => requestAnimationFrame(() => setFrames(showRevision(revision))));
  const onFrameMessage = useEffectEvent((event: MessageEvent) => {
    const position = readFilePreviewScroll(event.data);
    if (position !== undefined) {
      if (event.source === shownFrame.current?.contentWindow) scroll.current = position;
    } else if (
      next !== null &&
      event.source === nextFrame.current?.contentWindow &&
      isFilePreviewScrollRestored(event.data)
    ) {
      reveal(next);
    }
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- listens for the frames' scroll reports
  useEffect(() => {
    const onMessage = (event: MessageEvent) => onFrameMessage(event);
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- swaps in a revision whose load event never arrives
  useEffect(() => {
    if (next === null) return;
    const timer = setTimeout(() => setFrames(showRevision(next)), FILE_DOCUMENT_SWAP_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [next]);
  // The shown frame stays last so it paints on top and is never moved, which would reload it.
  return (
    <div className="relative min-h-0 flex-1">
      {[next, frames.shown].map((revision) =>
        revision === null ? null : (
          <iframe
            key={revision.key}
            ref={revision === next ? nextFrame : shownFrame}
            src={revision.src}
            title={props.title}
            className="absolute inset-0 size-full border-0"
            style={{ backgroundColor: "Canvas" }}
            sandbox="allow-scripts allow-forms allow-popups allow-downloads"
            inert={revision === next}
            aria-hidden={revision === next ? true : undefined}
            onLoad={
              revision === next
                ? (event) => {
                    if (scroll.current === null) {
                      reveal(revision);
                      return;
                    }
                    event.currentTarget.contentWindow?.postMessage(
                      filePreviewRestoreScrollMessage(scroll.current),
                      "*",
                    );
                  }
                : undefined
            }
          />
        ),
      )}
    </div>
  );
}

function useHtmlRenderBridge(props: {
  readonly threadRef?: ScopedThreadRef | undefined;
  readonly onContentHeight?: ((height: number) => void) | undefined;
  readonly onUnhandledEscape?: (() => void) | undefined;
  readonly onFullscreenChange?: ((fullscreen: boolean) => void) | undefined;
  readonly frames: () => ReadonlyArray<HTMLIFrameElement | null>;
}) {
  const theme = useHtmlRenderTheme();
  const [expandedImage, setExpandedImage] = useState<ExpandedImagePreview | null>(null);
  const keybindings = useAtomValue(primaryServerKeybindingsAtom);
  const environmentKeybindings = useAtomValue(
    serverEnvironment.configValueAtom(props.threadRef?.environmentId ?? null),
  )?.keybindings;
  const z3EmbedMode = useZ3Store((state) =>
    !state.hostActive ? "off" : state.mode === "locked" ? "locked" : "normal",
  );
  // Replay only Cmd/Ctrl chords exclusive to allowed commands regardless of when; live resolution could
  // otherwise type in the composer.
  const mac = isMacPlatform(navigator.platform);
  const resolve = (shortcut: KeybindingShortcut): HtmlRenderShortcut => ({
    key: shortcut.key,
    metaKey: shortcut.metaKey || (shortcut.modKey && mac),
    ctrlKey: shortcut.ctrlKey || (shortcut.modKey && !mac),
    shiftKey: shortcut.shiftKey,
    altKey: shortcut.altKey,
  });
  const blocked = [...keybindings, ...(environmentKeybindings ?? [])]
    .filter((binding) => !HTML_RENDER_SHORTCUT_COMMANDS.has(binding.command))
    .map((binding) => resolve(binding.shortcut));
  const shortcutsByKey = new Map<string, HtmlRenderShortcut>();
  for (const { command, shortcut } of keybindings) {
    if (
      HTML_RENDER_SHORTCUT_COMMANDS.has(command) &&
      (shortcut.metaKey || shortcut.ctrlKey || shortcut.modKey)
    ) {
      shortcutsByKey.set(shortcutConflictKey(shortcut), resolve(shortcut));
    }
  }
  const shortcuts = [...shortcutsByKey.values()];
  const z3Shortcuts =
    z3EmbedMode === "off"
      ? []
      : embedShortcuts(navigator.platform, z3EmbedMode === "locked").map(resolve);
  const postThemeTo = (frame: HTMLIFrameElement | null) => {
    frame?.contentWindow?.postMessage(htmlRenderThemeMessage(theme), "*");
  };
  const postShortcutsTo = (frame: HTMLIFrameElement | null) => {
    if (frame === null) return;
    if (z3Shortcuts.length === 0 || frame.closest(OWN_KEYS) !== null) {
      frame.contentWindow?.postMessage(htmlRenderShortcutsMessage(shortcuts, blocked), "*");
      return;
    }
    const z3Keys = new Set(
      z3Shortcuts.map((shortcut) => shortcutConflictKey({ ...shortcut, modKey: false })),
    );
    const merged = new Map<string, HtmlRenderShortcut>();
    for (const shortcut of [...shortcuts, ...z3Shortcuts]) {
      merged.set(shortcutConflictKey({ ...shortcut, modKey: false }), shortcut);
    }
    const filteredBlocked = blocked.filter(
      (shortcut) => !z3Keys.has(shortcutConflictKey({ ...shortcut, modKey: false })),
    );
    frame.contentWindow?.postMessage(
      htmlRenderShortcutsMessage([...merged.values()], filteredBlocked),
      "*",
    );
  };
  const readFrames = useEffectEvent(() => props.frames());
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- posts the current theme to the sandboxed iframe's window
  useEffect(() => {
    const message = htmlRenderThemeMessage(theme);
    for (const frame of readFrames()) {
      frame?.contentWindow?.postMessage(message, "*");
    }
  }, [theme]);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- posts allowed and blocked shortcuts to the sandboxed iframe's window
  useEffect(() => {
    for (const frame of readFrames()) {
      if (frame === null) continue;
      if (z3Shortcuts.length === 0 || frame.closest(OWN_KEYS) !== null) {
        frame.contentWindow?.postMessage(htmlRenderShortcutsMessage(shortcuts, blocked), "*");
        continue;
      }
      const z3Keys = new Set(
        z3Shortcuts.map((shortcut) => shortcutConflictKey({ ...shortcut, modKey: false })),
      );
      const merged = new Map<string, HtmlRenderShortcut>();
      for (const shortcut of [...shortcuts, ...z3Shortcuts]) {
        merged.set(shortcutConflictKey({ ...shortcut, modKey: false }), shortcut);
      }
      const filteredBlocked = blocked.filter(
        (shortcut) => !z3Keys.has(shortcutConflictKey({ ...shortcut, modKey: false })),
      );
      frame.contentWindow?.postMessage(
        htmlRenderShortcutsMessage([...merged.values()], filteredBlocked),
        "*",
      );
    }
  }, [blocked, shortcuts, z3Shortcuts]);
  // Pages can forge key/code pairs; reject pairs matching other bindings and require named keys to match the
  // shortcut.
  const isShortcut = useEffectEvent(
    (frame: HTMLIFrameElement, key: NonNullable<ReturnType<typeof readHtmlRenderKeyDown>>) => {
      const matches = (shortcut: HtmlRenderShortcut) =>
        matchesKeybindingShortcut(key, { ...shortcut, modKey: false }, navigator.platform);
      const namedKeyOk = (list: ReadonlyArray<HtmlRenderShortcut>) =>
        key.key.length === 1 ||
        key.key === "Dead" ||
        list.some((shortcut) => shortcut.key === normalizeEventKey(key.key));
      const allowed = shortcuts.filter(matches);
      if (allowed.length > 0 && !blocked.some(matches) && namedKeyOk(allowed)) return true;
      if (z3Shortcuts.length === 0 || frame.closest(OWN_KEYS) !== null) return false;
      const z3Allowed = z3Shortcuts.filter(matches);
      return z3Allowed.length > 0 && namedKeyOk(z3Allowed);
    },
  );
  const openChangeRequestLink = useOpenChangeRequestLink(props.threadRef);
  const openIssueLink = useOpenIssueLink(props.threadRef);
  const openLink = useOpenLink(props.threadRef);
  const open = useEffectEvent((url: string, modifiers: { metaKey: boolean; ctrlKey: boolean }) => {
    if (modifiers.metaKey || modifiers.ctrlKey) {
      void readLocalApi()
        ?.shell.openExternal(url)
        .catch((cause: unknown) => console.error(cause));
      return;
    }
    const event = {
      ...modifiers,
      preventDefault: () => undefined,
      stopPropagation: () => undefined,
    };
    if (
      props.threadRef !== undefined &&
      (openChangeRequestLink(event, url, undefined, props.threadRef.environmentId) ||
        openIssueLink(event, url, props.threadRef.environmentId))
    ) {
      return;
    }
    void openLink(url, { event: modifiers }).catch((cause: unknown) => console.error(cause));
  });
  const { onFullscreenChange } = props;
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- reports fullscreen to the parent while the image viewer is open, and clears it on unmount
  useEffect(() => {
    if (expandedImage === null) return;
    onFullscreenChange?.(true);
    return () => onFullscreenChange?.(false);
  }, [expandedImage, onFullscreenChange]);
  // Links, keys and images require frame focus and recent reader activity: a page can take
  // focus by script, so this blocks opens on load, though not a page that waits for the
  // reader's next input.
  const onFrameMessage = useEffectEvent((frame: HTMLIFrameElement, event: MessageEvent) => {
    const height = readHtmlRenderContentHeight(event.data);
    if (height !== undefined) {
      props.onContentHeight?.(height);
      return;
    }
    if (document.activeElement !== frame) return;
    const key = readHtmlRenderKeyDown(event.data);
    // Escape does not grant transient user activation.
    if (key?.key === "Escape") {
      if (expandedImage === null) props.onUnhandledEscape?.();
      return;
    }
    if (navigator.userActivation?.isActive === false) return;
    const linkRequest = readHtmlRenderLinkRequest(event.data);
    if (linkRequest !== undefined) {
      open(linkRequest.url, linkRequest);
      frame.contentWindow?.postMessage(htmlRenderResult(linkRequest.id), "*");
      return;
    }
    if (key !== undefined) {
      if (isShortcut(frame, key)) {
        frame.dispatchEvent(
          new KeyboardEvent("keydown", { ...key, bubbles: true, cancelable: true }),
        );
      }
      return;
    }
    const imageRequest = readHtmlRenderImageRequest(event.data);
    if (imageRequest !== undefined) {
      setExpandedImage({ images: [...imageRequest.images], index: imageRequest.index });
    }
  });
  return {
    theme,
    postTo: (frame: HTMLIFrameElement | null) => {
      postThemeTo(frame);
      postShortcutsTo(frame);
    },
    onFrameMessage,
    dialog:
      expandedImage !== null ? (
        <ExpandedImageDialog preview={expandedImage} onClose={() => setExpandedImage(null)} />
      ) : null,
  };
}

interface PreparedHtmlRevision {
  readonly key: string;
  readonly srcDoc: string;
}

interface PreparedHtmlFrames {
  readonly shown: PreparedHtmlRevision;
  readonly next: PreparedHtmlRevision | null;
}

const showPreparedRevision =
  (next: PreparedHtmlRevision) =>
  (current: PreparedHtmlFrames): PreparedHtmlFrames =>
    current.next === next ? { shown: next, next: null } : current;

function PreparedHtmlFileDocument(props: {
  readonly documentKey: string;
  readonly srcDoc: string;
  readonly title: string;
  readonly threadRef?: ScopedThreadRef | undefined;
}) {
  const [frames, setFrames] = useState<PreparedHtmlFrames>(() => ({
    shown: { key: props.documentKey, srcDoc: props.srcDoc },
    next: null,
  }));
  if ((frames.next ?? frames.shown).key !== props.documentKey) {
    setFrames({
      shown: frames.shown,
      next:
        frames.shown.key === props.documentKey
          ? null
          : { key: props.documentKey, srcDoc: props.srcDoc },
    });
  }
  const { next } = frames;
  const shownFrame = useRef<HTMLIFrameElement>(null);
  const nextFrame = useRef<HTMLIFrameElement>(null);
  const scroll = useRef<FilePreviewScroll | null>(null);
  const bridge = useHtmlRenderBridge({
    threadRef: props.threadRef,
    frames: () => [shownFrame.current, nextFrame.current],
  });
  const reveal = (revision: PreparedHtmlRevision) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setFrames(showPreparedRevision(revision))),
    );
  const onMessage = useEffectEvent((event: MessageEvent) => {
    const shown = shownFrame.current;
    if (shown !== null && event.source === shown.contentWindow) {
      const position = readFilePreviewScroll(event.data);
      if (position !== undefined) {
        scroll.current = position;
        return;
      }
      const mediaMenu = readFilePreviewMediaContextMenu(event.data);
      if (mediaMenu !== undefined) {
        if (navigator.userActivation?.isActive === false) return;
        const api = readLocalApi();
        if (!api) return;
        const rect = shown.getBoundingClientRect();
        void api.contextMenu
          .show(
            [{ id: "copy-path", label: m(msg("Copy full path")) }],
            { x: rect.left + mediaMenu.clientX, y: rect.top + mediaMenu.clientY },
            "mouse",
          )
          .then((action) => {
            if (action === "copy-path") {
              void writeTextToClipboard(mediaMenu.path, {
                target: "file path",
                unavailableMessage: msg("Clipboard API is unavailable while copying file path."),
                failureMessage: msg("Failed to copy file path to the clipboard."),
              }).catch((cause: unknown) => console.error(cause));
            }
          });
        return;
      }
      bridge.onFrameMessage(shown, event);
      return;
    }
    if (
      next !== null &&
      event.source === nextFrame.current?.contentWindow &&
      isFilePreviewScrollRestored(event.data)
    ) {
      reveal(next);
    }
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- listens for scroll, link, shortcut, and image messages from the prepared frames
  useLayoutEffect(() => {
    const listener = (event: MessageEvent) => onMessage(event);
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, []);
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- swaps in a revision whose load event never arrives
  useEffect(() => {
    if (next === null) return;
    const timer = setTimeout(
      () => setFrames(showPreparedRevision(next)),
      FILE_DOCUMENT_SWAP_TIMEOUT_MS,
    );
    return () => clearTimeout(timer);
  }, [next]);
  return (
    <>
      <div className="relative min-h-0 flex-1">
        {[next, frames.shown].map((revision) =>
          revision === null ? null : (
            <iframe
              key={revision.key}
              ref={revision === next ? nextFrame : shownFrame}
              srcDoc={revision.srcDoc}
              title={props.title}
              className="absolute inset-0 size-full border-0"
              style={{
                colorScheme: bridge.theme.appearance,
                backgroundColor: bridge.theme.variables["--background"],
              }}
              // Never allow-same-origin: the opaque origin keeps the page out of the app's session.
              sandbox="allow-scripts allow-forms"
              allow="fullscreen"
              inert={revision === next}
              aria-hidden={revision === next ? true : undefined}
              onLoad={(event) => {
                bridge.postTo(event.currentTarget);
                if (revision !== next) return;
                if (scroll.current === null) {
                  reveal(revision);
                  return;
                }
                event.currentTarget.contentWindow?.postMessage(
                  filePreviewRestoreScrollMessage(scroll.current),
                  "*",
                );
              }}
            />
          ),
        )}
      </div>
      {bridge.dialog}
    </>
  );
}

/** Keep the initial URL while mounted; re-signing must not reload the page. */
export function HtmlRenderDocument(props: {
  readonly src: string;
  readonly title: string;
  readonly frameRef?: React.RefObject<HTMLIFrameElement | null>;
  readonly className?: string;
  readonly threadRef?: ScopedThreadRef | undefined;
  readonly onContentHeight?: (height: number) => void;
  readonly onUnhandledEscape?: () => void;
  /** Keeps the page's scrollIntoView calls from scrolling the host, for frames inline in the chat. */
  readonly containScroll?: boolean | undefined;
  /** Reports fullscreen changes so virtualized rows can stay mounted. */
  readonly onFullscreenChange?: ((fullscreen: boolean) => void) | undefined;
}) {
  const internalFrameRef = useRef<HTMLIFrameElement>(null);
  const frameRef = props.frameRef ?? internalFrameRef;
  const bridge = useHtmlRenderBridge({
    threadRef: props.threadRef,
    onContentHeight: props.onContentHeight,
    onUnhandledEscape: props.onUnhandledEscape,
    onFullscreenChange: props.onFullscreenChange,
    frames: () => [frameRef.current],
  });
  const [src] = useState(
    () =>
      `${props.src.split("#", 1)[0]}${htmlRenderThemeFragment(bridge.theme)}${props.containScroll ? HTML_RENDER_CONTAIN_SCROLL_FRAGMENT : ""}`,
  );
  const [loaded, setLoaded] = useState(false);
  const onFrameMessage = useEffectEvent((frame: HTMLIFrameElement, event: MessageEvent) =>
    bridge.onFrameMessage(frame, event),
  );
  // Attach at commit because a fast page may post its initial height before passive effects run.
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- attaches a window message listener for the iframe at commit, before its first height post
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (frame === null) return;
    const onMessage = (event: MessageEvent) => {
      if (event.source === frame.contentWindow) onFrameMessage(frame, event);
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frameRef]);
  return (
    <>
      <iframe
        ref={frameRef}
        src={src}
        title={props.title}
        // Never allow-same-origin: the opaque origin keeps the page out of the app's session.
        sandbox="allow-scripts allow-forms"
        // Lets a page's video or image viewer take the screen.
        allow="fullscreen"
        loading={props.onUnhandledEscape === undefined ? "lazy" : "eager"}
        onLoad={(event) => {
          setLoaded(true);
          const frame = event.currentTarget;
          // A navigation can leave the frame element focused while keys still go to the old document.
          if (props.onUnhandledEscape !== undefined && document.activeElement === frame) {
            frame.contentWindow?.focus();
          }
          // Covers a theme change that landed while the page was loading.
          bridge.postTo(event.currentTarget);
        }}
        // Match the blank document's scheme to avoid dark-mode white flashes, then follow the app after load.
        className={cn("border-0 scheme-light", props.className)}
        style={loaded ? { colorScheme: bridge.theme.appearance } : undefined}
      />
      {bridge.dialog}
    </>
  );
}
