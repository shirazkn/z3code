import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import { resolveProviderInstanceDisplayName } from "@t3tools/client-runtime/state/provider-instance-display";
import { executeAtomQuery } from "@t3tools/client-runtime/state/runtime";
import { turnItemDetailRevision } from "@t3tools/client-runtime/work-log/item-detail";
import {
  AuthPreviewOperateScope,
  BROWSER_PROFILE_MAX_COUNT,
  DEFAULT_BROWSER_PROFILE_ID,
  type EnvironmentId,
  type OrchestrationV2TurnItem,
  type ProjectEntry,
  type ScopedThreadRef,
} from "@t3tools/contracts";
import { isWorkspaceImagePreviewPath } from "@t3tools/shared/filePreview";
import {
  AppWindowIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  FileIcon,
  FileTextIcon,
  FolderIcon,
  FolderOpenIcon,
  GlobeIcon,
  ImageIcon,
  PanelRightOpenIcon,
  RefreshCwIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { openUrlInPreview } from "../browser/openFileInPreview";
import { Popover, PopoverPopup, PopoverTrigger } from "../components/ui/popover";
import { Tooltip, TooltipPopup, TooltipTrigger } from "../components/ui/tooltip";
import { getClientSettings, updateClientSettings } from "../hooks/useSettings";
import { ensureLocalApi } from "../localApi";
import { useRightPanelStore } from "../rightPanelStore";
import { appAtomRegistry } from "../rpc/atomRegistry";
import { readThreadShell, useQuietThreadProjection } from "../state/entities";
import { filesystemEnvironment, useFilesystemReadAccess } from "../state/filesystem";
import { environmentPresentations } from "../state/presentation";
import { previewEnvironment } from "../state/preview";
import { projectEnvironment } from "../state/projects";
import { useTurnItemDetail } from "../state/queries";
import { useEnvironmentScope } from "../state/session";
import { useAtomCommand } from "../state/use-atom-command";
import {
  accountProfile,
  artifactDirFor,
  artifactEntryName,
  artifactEntryPath,
  artifactOf,
  artifactProbePath,
  artifactProbeRevision,
  latestArtifactCall,
  sortArtifactEntries,
} from "./artifacts";

const HTML_EXTENSION = /\.(?:html|htm)$/i;
const DOC_EXTENSION = /\.(?:md|mdx|markdown|mmd|mermaid|txt|json|csv|tsv)$/i;

const BUTTON_CLASS =
  "absolute top-1 z-[55] flex size-5 cursor-pointer items-center justify-center rounded-md text-muted-foreground [-webkit-app-region:no-drag] hover:bg-foreground/10 hover:text-foreground";

const homeDirCache = new Map<EnvironmentId, string>();

/** Clears the per-environment remote `$HOME` cache between test runs. */
export function resetArtifactHomeCacheForTests(): void {
  homeDirCache.clear();
}

/** Resolves an environment's absolute `$HOME` once via `filesystem.browse("~")`. */
async function resolveEnvironmentHome(
  environmentId: EnvironmentId,
  signal: AbortSignal,
): Promise<string | null> {
  const cached = homeDirCache.get(environmentId);
  if (cached !== undefined) return cached;

  const result = await executeAtomQuery(
    appAtomRegistry,
    filesystemEnvironment.browse({ environmentId, input: { partialPath: "~" } }),
    { refresh: true, reportFailure: false, reportDefect: false, signal },
  );
  if (result._tag !== "Success") return null;
  const home = result.value.parentPath.trim();
  if (home === "") return null;
  homeDirCache.set(environmentId, home);
  return home;
}

/** The browser profile of the account that runs the thread; it is added on first use. */
async function profileFor(threadRef: ScopedThreadRef): Promise<string> {
  const instanceId = readThreadShell(threadRef)?.modelSelection.instanceId;
  if (instanceId === undefined) {
    console.info("[z3] artifact opens in the default profile: the thread names no account");
    return DEFAULT_BROWSER_PROFILE_ID;
  }
  const snapshot = appAtomRegistry
    .get(environmentPresentations.providersByEnvironmentAtom)
    .get(threadRef.environmentId)
    ?.find((candidate) => candidate.instanceId === instanceId);
  const profile = accountProfile(
    instanceId,
    snapshot === undefined ? instanceId : resolveProviderInstanceDisplayName(snapshot),
  );
  const { browserProfiles } = getClientSettings();
  if (browserProfiles.some((candidate) => candidate.id === profile.id)) return profile.id;
  if (browserProfiles.length >= BROWSER_PROFILE_MAX_COUNT) {
    console.info(
      `[z3] artifact opens in the default profile: ${browserProfiles.length} profiles, the limit is ${BROWSER_PROFILE_MAX_COUNT}`,
    );
    return DEFAULT_BROWSER_PROFILE_ID;
  }
  await updateClientSettings({ browserProfiles: [...browserProfiles, profile] });
  return profile.id;
}

function EntryFileIcon({ path }: { path: string }) {
  if (isWorkspaceImagePreviewPath(path))
    return <ImageIcon className="size-3.5 shrink-0 opacity-75" />;
  if (HTML_EXTENSION.test(path)) return <GlobeIcon className="size-3.5 shrink-0 opacity-75" />;
  if (DOC_EXTENSION.test(path)) return <FileTextIcon className="size-3.5 shrink-0 opacity-75" />;
  return <FileIcon className="size-3.5 shrink-0 opacity-75" />;
}

/** Lists direct children of one directory inside the thread's artifact folder. */
async function fetchArtifactDirectory(
  environmentId: EnvironmentId,
  artifactDir: string,
  directoryPath: string,
  signal?: AbortSignal,
): Promise<ReadonlyArray<ProjectEntry> | null> {
  const result = await executeAtomQuery(
    appAtomRegistry,
    projectEnvironment.listEntries({
      environmentId,
      input: { cwd: artifactDir, directoryPath },
    }),
    {
      refresh: true,
      reportFailure: false,
      reportDefect: false,
      ...(signal ? { signal } : {}),
    },
  );
  if (result._tag !== "Success") return null;
  return sortArtifactEntries(
    result.value.entries.filter(
      (entry) => entry.path.slice(0, Math.max(0, entry.path.lastIndexOf("/"))) === directoryPath,
    ),
  );
}

/** Probes `~/.cache/t3-artifacts/<threadId>` until found, avoiding RPCs during token streaming. */
function useArtifactDirectory(
  threadRef: ScopedThreadRef,
  probeRevision: string,
  canReadFiles: boolean,
): string | null {
  const key = scopedThreadKey(threadRef);
  const [resolved, setResolved] = useState<{ readonly key: string; readonly dir: string | null }>({
    key,
    dir: null,
  });
  const currentDir = resolved.key === key ? resolved.dir : null;

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- probes remote artifact directory existence on mount and after completed tools/runs
  useEffect(() => {
    if (!canReadFiles || currentDir !== null || probeRevision.length === 0) return;
    const controller = new AbortController();
    void (async () => {
      const probe = await executeAtomQuery(
        appAtomRegistry,
        filesystemEnvironment.getMetadata({
          environmentId: threadRef.environmentId,
          input: { paths: [artifactProbePath(threadRef.threadId)] },
        }),
        { refresh: true, reportFailure: false, reportDefect: false, signal: controller.signal },
      );
      if (controller.signal.aborted || probe._tag !== "Success") return;
      if (probe.value.entries[0]?.kind !== "directory") return;
      const home = await resolveEnvironmentHome(threadRef.environmentId, controller.signal);
      if (controller.signal.aborted || home === null) return;
      setResolved({ key, dir: artifactDirFor(home, threadRef.threadId) });
    })();
    return () => {
      controller.abort();
    };
  }, [canReadFiles, currentDir, key, probeRevision, threadRef.environmentId, threadRef.threadId]);

  return currentDir;
}

function ArtifactDirectoryPopoverContent({
  threadRef,
  artifactDir,
  claudeArtifact,
  onOpenClaudeArtifact,
  onClose,
}: {
  threadRef: ScopedThreadRef;
  artifactDir: string;
  claudeArtifact: { readonly url: string; readonly title: string | null } | null;
  onOpenClaudeArtifact: (inPanel: boolean) => void;
  onClose: () => void;
}) {
  const [entriesByDir, setEntriesByDir] = useState<
    ReadonlyMap<string, ReadonlyArray<ProjectEntry>>
  >(() => new Map());
  const [expandedDirs, setExpandedDirs] = useState<ReadonlySet<string>>(() => new Set());
  const [loadingDirs, setLoadingDirs] = useState<ReadonlySet<string>>(() => new Set([""]));
  const [error, setError] = useState<string | null>(null);
  const mountedControllerRef = useRef<AbortController | null>(null);

  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- fetches the root directory when the popover opens and aborts on close
  useEffect(() => {
    const controller = new AbortController();
    mountedControllerRef.current = controller;
    void fetchArtifactDirectory(threadRef.environmentId, artifactDir, "", controller.signal).then(
      (children) => {
        if (controller.signal.aborted) return;
        setLoadingDirs((prev) => {
          const next = new Set(prev);
          next.delete("");
          return next;
        });
        if (children === null) {
          setError("Could not read artifacts folder.");
          return;
        }
        setError(null);
        setEntriesByDir((prev) => new Map(prev).set("", children));
      },
    );
    return () => {
      controller.abort();
      if (mountedControllerRef.current === controller) mountedControllerRef.current = null;
    };
  }, [artifactDir, threadRef.environmentId]);

  const loadDirectory = (directoryPath: string) => {
    const signal = mountedControllerRef.current?.signal;
    setLoadingDirs((prev) => new Set(prev).add(directoryPath));
    void fetchArtifactDirectory(threadRef.environmentId, artifactDir, directoryPath, signal).then(
      (children) => {
        if (signal?.aborted) return;
        setLoadingDirs((prev) => {
          const next = new Set(prev);
          next.delete(directoryPath);
          return next;
        });
        if (children === null) {
          if (directoryPath === "") setError("Could not read artifacts folder.");
          return;
        }
        if (directoryPath === "") setError(null);
        setEntriesByDir((prev) => new Map(prev).set(directoryPath, children));
      },
    );
  };

  const handleRefresh = () => {
    loadDirectory("");
    for (const dir of expandedDirs) {
      loadDirectory(dir);
    }
  };

  const toggleDir = (directoryPath: string) => {
    const opening = !expandedDirs.has(directoryPath);
    setExpandedDirs((prev) => {
      const next = new Set(prev);
      if (opening) next.add(directoryPath);
      else next.delete(directoryPath);
      return next;
    });
    if (opening && !entriesByDir.has(directoryPath)) {
      loadDirectory(directoryPath);
    }
  };

  const openFile = (relativePath: string) => {
    useRightPanelStore.getState().openFile(threadRef, artifactEntryPath(artifactDir, relativePath));
    onClose();
  };

  const openFolderInPanel = () => {
    useRightPanelStore.getState().openFile(threadRef, artifactDir);
    onClose();
  };

  const renderRows = (directoryPath: string, depth: number): ReactNode => {
    const entries = entriesByDir.get(directoryPath);
    if (entries === undefined) {
      if (loadingDirs.has(directoryPath)) {
        return (
          <div
            className="px-2 py-1 text-muted-foreground text-xs"
            style={{ paddingLeft: `${depth * 12 + 8}px` }}
          >
            Loading…
          </div>
        );
      }
      return null;
    }
    if (entries.length === 0) {
      return (
        <div
          className="px-2 py-1 text-muted-foreground text-xs"
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
        >
          {directoryPath === "" ? "No artifacts yet" : "Empty folder"}
        </div>
      );
    }
    return entries.map((entry) => {
      const name = artifactEntryName(entry.path);
      if (entry.kind === "directory") {
        const expanded = expandedDirs.has(entry.path);
        return (
          <div key={entry.path}>
            <button
              type="button"
              className="flex w-full cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-left text-foreground text-xs hover:bg-accent"
              style={{ paddingLeft: `${depth * 12 + 6}px` }}
              onClick={() => toggleDir(entry.path)}
            >
              {expanded ? (
                <ChevronDownIcon className="size-3 shrink-0 text-muted-foreground" />
              ) : (
                <ChevronRightIcon className="size-3 shrink-0 text-muted-foreground" />
              )}
              {expanded ? (
                <FolderOpenIcon className="size-3.5 shrink-0 text-muted-foreground" />
              ) : (
                <FolderIcon className="size-3.5 shrink-0 text-muted-foreground" />
              )}
              <span className="min-w-0 flex-1 truncate">{name}</span>
            </button>
            {expanded ? renderRows(entry.path, depth + 1) : null}
          </div>
        );
      }
      return (
        <button
          key={entry.path}
          type="button"
          className="flex w-full cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-left text-foreground text-xs hover:bg-accent"
          style={{ paddingLeft: `${depth * 12 + 20}px` }}
          onClick={() => openFile(entry.path)}
        >
          <EntryFileIcon path={entry.path} />
          <span className="min-w-0 flex-1 truncate">{name}</span>
        </button>
      );
    });
  };

  const rootLoading = loadingDirs.has("");

  return (
    <div data-z3-artifact-browser className="flex flex-col">
      <div className="flex items-center justify-between gap-2 border-border/60 border-b px-2.5 py-1.5">
        <span className="truncate font-medium text-foreground text-xs">Artifacts</span>
        <div className="flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label="Refresh artifacts"
                  className="flex size-5 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  onClick={handleRefresh}
                />
              }
            >
              <RefreshCwIcon className={`size-3 ${rootLoading ? "animate-spin" : ""}`} />
            </TooltipTrigger>
            <TooltipPopup side="bottom">Refresh</TooltipPopup>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label="Open artifacts folder in panel"
                  className="flex size-5 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"
                  onClick={openFolderInPanel}
                />
              }
            >
              <PanelRightOpenIcon className="size-3" />
            </TooltipTrigger>
            <TooltipPopup side="bottom">Open folder in panel</TooltipPopup>
          </Tooltip>
        </div>
      </div>
      {claudeArtifact !== null ? (
        <div className="border-border/60 border-b p-1">
          <button
            type="button"
            className="flex w-full cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 text-left text-foreground text-xs hover:bg-accent"
            onClick={(event) => {
              onOpenClaudeArtifact(event.altKey);
              onClose();
            }}
          >
            <ExternalLinkIcon className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">
              {claudeArtifact.title ?? "Claude artifact"}
            </span>
            <span className="shrink-0 text-3xs text-muted-foreground">Claude</span>
          </button>
        </div>
      ) : null}
      <div className="max-h-72 overflow-y-auto p-1">
        {error !== null ? (
          <div className="px-2 py-1.5 text-muted-foreground text-xs">{error}</div>
        ) : (
          renderRows("", 0)
        )}
      </div>
    </div>
  );
}

/** Title-bar artifact icon: opens a popover file browser for `~/.cache/t3-artifacts/<threadId>`, or the Claude link directly. */
export function PaneArtifact({ threadRef }: { threadRef: ScopedThreadRef }) {
  const structure = useQuietThreadProjection(threadRef);
  const items = (structure?.projection.turnItems ?? []) as ReadonlyArray<OrchestrationV2TurnItem>;
  const runs = structure?.projection.runs ?? [];
  const call = structure === null ? null : latestArtifactCall(items);
  // The wire leaves a tool's output out; the full call holds the artifact's link.
  const detail = useTurnItemDetail(
    call === null
      ? null
      : {
          environmentId: threadRef.environmentId,
          threadId: threadRef.threadId,
          itemId: call.id,
          revision: turnItemDetailRevision(call),
        },
  );
  const canPreview = useEnvironmentScope(threadRef.environmentId, AuthPreviewOperateScope);
  const { canReadFiles } = useFilesystemReadAccess(threadRef.environmentId);
  const openPreview = useAtomCommand(previewEnvironment.open, { reportFailure: false });
  const claudeArtifact = artifactOf(detail.data?.item ?? call ?? { type: "", status: "" });
  const probeRevision = artifactProbeRevision(runs, items);
  const artifactDir = useArtifactDirectory(threadRef, probeRevision, canReadFiles);
  const [popoverOpen, setPopoverOpen] = useState(false);

  if (artifactDir === null && claudeArtifact === null) return null;

  // claude.ai's bot check fails in the Browser panel, so the system browser is the default.
  const openClaude = async (inPanel: boolean) => {
    if (claudeArtifact === null) return;
    if (inPanel && canPreview) {
      const profileId = await profileFor(threadRef);
      const result = await openUrlInPreview({
        threadRef,
        url: claudeArtifact.url,
        openPreview,
        profileId,
      });
      if (result._tag === "Success") return;
      console.info("[z3] the browser panel did not open the artifact; using the system browser", {
        thread: scopedThreadKey(threadRef),
        profileId,
      });
    } else if (inPanel) {
      console.info("[z3] no browser panel access here; the artifact opens in the system browser");
    }
    await ensureLocalApi().shell.openExternal(claudeArtifact.url);
  };

  if (artifactDir === null && claudeArtifact !== null) {
    const label = `Open artifact${claudeArtifact.title === null ? "" : `: ${claudeArtifact.title}`}`;
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <button
              type="button"
              data-z3-artifact
              aria-label={label}
              className={BUTTON_CLASS}
              onClick={(event) => void openClaude(event.altKey)}
            />
          }
        >
          <AppWindowIcon className="size-3.5" />
        </TooltipTrigger>
        <TooltipPopup side="bottom">{label} (Alt-click: Browser panel)</TooltipPopup>
      </Tooltip>
    );
  }

  const label = "Open thread artifacts";
  return (
    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
      <Tooltip disabled={popoverOpen}>
        <PopoverTrigger
          render={
            <TooltipTrigger
              render={
                <button
                  type="button"
                  data-z3-artifact
                  aria-label={label}
                  className={BUTTON_CLASS}
                />
              }
            />
          }
        >
          <AppWindowIcon className="size-3.5" />
        </PopoverTrigger>
        <TooltipPopup side="bottom">Thread artifacts</TooltipPopup>
      </Tooltip>
      <PopoverPopup align="end" padding="none" side="bottom" width="sm">
        {popoverOpen && artifactDir !== null ? (
          <ArtifactDirectoryPopoverContent
            threadRef={threadRef}
            artifactDir={artifactDir}
            claudeArtifact={claudeArtifact}
            onOpenClaudeArtifact={(inPanel) => void openClaude(inPanel)}
            onClose={() => setPopoverOpen(false)}
          />
        ) : null}
      </PopoverPopup>
    </Popover>
  );
}
