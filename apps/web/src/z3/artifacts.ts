import type { BrowserProfile, ProjectEntry } from "@t3tools/contracts";

// Fleeting per-thread artifact root relative to the environment's home directory.
const ARTIFACT_ROOT_RELATIVE = ".cache/t3-artifacts";

/** An Artifact tool call as the thread lists it; the wire leaves `output` out. */
export interface ArtifactCall {
  readonly type: string;
  readonly toolName?: string | null | undefined;
  readonly status: string;
  readonly input?: unknown;
  readonly output?: unknown;
}

// Calls that name no single artifact to show.
const NO_ARTIFACT_ACTIONS = new Set(["list", "quickstart", "delete", "pin", "unpin"]);

const record = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null ? (value as Record<string, unknown>) : null;
const text = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? value : null;

const isWindowsDrivePath = (value: string) => /^[a-zA-Z]:[\\/]/.test(value);

/** Home-relative probe path for `filesystem.getMetadata` (the server expands `~/`). */
export function artifactProbePath(threadId: string): string {
  return `~/${ARTIFACT_ROOT_RELATIVE}/${threadId}`;
}

/** Joins a remote home directory with the thread's fleeting artifact folder. */
export function artifactDirFor(homeDir: string, threadId: string): string {
  const sep = isWindowsDrivePath(homeDir) ? "\\" : "/";
  const base = homeDir.replace(/[\\/]+$/u, "");
  const relative =
    sep === "\\" ? ARTIFACT_ROOT_RELATIVE.replaceAll("/", "\\") : ARTIFACT_ROOT_RELATIVE;
  return `${base}${sep}${relative}${sep}${threadId}`;
}

/** Joins an artifact folder root with a slash-separated entry path returned by `projects.listEntries`. */
export function artifactEntryPath(rootDir: string, relativePath: string): string {
  const sep = isWindowsDrivePath(rootDir) ? "\\" : "/";
  const base = rootDir.replace(/[\\/]+$/u, "");
  const clean = relativePath.replace(/^[\\/]+/u, "");
  const joined = sep === "\\" ? clean.replaceAll("/", "\\") : clean;
  return joined === "" ? base : `${base}${sep}${joined}`;
}

/** Basename of a slash-separated relative entry path. */
export function artifactEntryName(relativePath: string): string {
  const trimmed = relativePath.replace(/\/+$/u, "");
  const slash = trimmed.lastIndexOf("/");
  return slash === -1 ? trimmed : trimmed.slice(slash + 1);
}

/** Directories first, then files, sorted naturally by basename. */
export function sortArtifactEntries<T extends Pick<ProjectEntry, "kind" | "path">>(
  entries: ReadonlyArray<T>,
): T[] {
  return [...entries].toSorted((a, b) => {
    if (a.kind !== b.kind) return a.kind === "directory" ? -1 : 1;
    return artifactEntryName(a.path).localeCompare(artifactEntryName(b.path), undefined, {
      numeric: true,
      sensitivity: "base",
    });
  });
}

/** Re-stat key that advances when runs settle or file-producing tools finish (never on streamed text). */
export function artifactProbeRevision(
  runs: ReadonlyArray<{ readonly id: string; readonly status: string }>,
  items: ReadonlyArray<{ readonly type: string; readonly status: string }>,
): string {
  const latest = runs.at(-1);
  let completedTools = 0;
  for (const item of items) {
    if (
      item.status === "completed" &&
      (item.type === "file_change" ||
        item.type === "command_execution" ||
        item.type === "dynamic_tool" ||
        item.type === "mcp_tool_call")
    ) {
      completedTools += 1;
    }
  }
  return `${runs.length}:${latest?.id ?? ""}:${latest?.status ?? ""}:${completedTools}`;
}

/** The thread's newest finished Artifact tool call that can name an artifact. */
export function latestArtifactCall<T extends ArtifactCall>(items: ReadonlyArray<T>): T | null {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index]!;
    if (item.type !== "dynamic_tool" || item.toolName !== "Artifact") continue;
    if (item.status !== "completed") continue;
    const action = text(record(item.input)?.action);
    if (action === null || !NO_ARTIFACT_ACTIONS.has(action)) return item;
  }
  return null;
}

/** The artifact a call published, updated or read: its claude.ai link and its title. */
export function artifactOf(call: ArtifactCall): { url: string; title: string | null } | null {
  const output = record(call.output);
  const read = record(output?.read);
  const url = text(output?.url) ?? text(read?.url) ?? text(record(call.input)?.url);
  if (url === null || !/^https:\/\/claude\.ai\//u.test(url)) return null;
  return { url, title: text(output?.title) ?? text(read?.title) };
}

/** The browser profile that holds one provider account's claude.ai sign-in. */
export function accountProfile(instanceId: string, displayName: string): BrowserProfile {
  return {
    id: `z3:${instanceId}`.slice(0, 64),
    name: displayName.slice(0, 48),
    kind: "persistent",
  };
}
