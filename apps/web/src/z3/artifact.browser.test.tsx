import "~/index.css";

import { createMemoryHistory } from "@tanstack/react-router";
import { DEFAULT_CLIENT_SETTINGS } from "@t3tools/contracts/settings";
import { WS_METHODS } from "@t3tools/contracts";
import type * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { AppRoot } from "~/AppRoot";
import { useComposerDraftStore } from "~/composerDraftStore";
// The route loads ChatView lazily; importing it keeps its first transform out of the test.
import "~/components/ChatView";
import { __setClientSettingsForTests, getClientSettings } from "~/hooks/useSettings";
import { useRightPanelStore } from "~/rightPanelStore";
import { getRouter } from "~/router";
import {
  ENVIRONMENT_ID,
  answerRpc,
  assistantItem,
  installFakeEnvironment,
  threadWithHistory,
  type FakeDriver,
  type FakeThread,
} from "../../test/fakeEnvironment";
import { render } from "../../test/render";
import { createLayout } from "./layout";
import { resetArtifactHomeCacheForTests } from "./PaneArtifact";
import { useZ3Store } from "./store";

// The socket is faked; see test/appScenarios.renders.tsx.
vi.mock("../../../../packages/client-runtime/src/connection/driver.ts", async (importOriginal) => {
  const [actual, { fakeDriver }, Layer] = await Promise.all([
    importOriginal<{ readonly ConnectionDriver: Context.Key<unknown, FakeDriver> }>(),
    import("../../test/fakeEnvironment"),
    import("effect/Layer"),
  ]);
  return { ...actual, layer: Layer.succeed(actual.ConnectionDriver, fakeDriver) };
});

// The fake environment does not serve project files, and a new draft waits for that read.
vi.mock(import("~/lib/t3ProjectFileDefaults"), () => ({
  peekT3ProjectFile: () => null,
  readT3ProjectFile: () => Promise.resolve(null),
}));

function setup(threads: ReadonlyArray<FakeThread>) {
  useZ3Store.setState({
    layout: createLayout(null),
    routeKey: null,
    mode: "normal",
    focusRequest: null,
  });
  useComposerDraftStore.setState({
    draftsByThreadKey: {},
    draftThreadsByThreadKey: {},
    logicalProjectDraftThreadKeyByLogicalProjectKey: {},
    promotedDraftRedirects: {},
  });
  __setClientSettingsForTests({
    ...DEFAULT_CLIENT_SETTINGS,
    boringSidebarEnabled: true,
    onboardingCompletedAt: "2026-01-01T00:00:00.000Z",
  });
  return installFakeEnvironment(threads);
}

async function openThread(thread: FakeThread) {
  const router = getRouter(
    createMemoryHistory({ initialEntries: [`/${ENVIRONMENT_ID}/${thread.id}`] }),
  );
  await router.load();
  // AppRoot brings its own router.
  const screen = await render(<AppRoot router={router} />, { router: false });
  await expect.element(page.getByText(`Answer 0 for ${thread.id}.`)).toBeVisible();
  return { router, screen };
}

const ARTIFACT_URL = "https://claude.ai/artifact/AAAAAAAAAAAAAAAAAAAAAA";

it("a pane whose thread published an artifact shows a button; Alt-click opens it for its account", async () => {
  const plain = threadWithHistory("z3-plain", 1);
  const base = threadWithHistory("z3-artifact", 1);
  const {
    messageId: _messageId,
    text: _text,
    streaming: _streaming,
    ...item
  } = assistantItem(base.id, base.runs[0]!.id, "z3-artifact-call", 9, "");
  const thread: FakeThread = {
    ...base,
    items: [
      ...base.items,
      {
        ...item,
        type: "dynamic_tool",
        toolName: "Artifact",
        input: { file_path: "/tmp/status.html" },
        output: { url: ARTIFACT_URL, title: "Status" },
      },
    ],
  };
  using _environment = setup([thread, plain]);
  await page.viewport(1600, 800);
  const { router, screen } = await openThread(thread);
  await using _screen = screen;

  const button = page.getByRole("button", { name: "Open artifact: Status" });
  await expect.element(button).toBeVisible();
  await userEvent.keyboard("{Alt>}");
  await userEvent.click(button);
  await userEvent.keyboard("{/Alt}");
  // The thread's account gets its own browser profile before the panel opens the link.
  const instanceId = thread.modelSelection!.instanceId;
  await vi.waitFor(() =>
    expect(getClientSettings().browserProfiles.map((profile) => profile.id)).toEqual([
      `z3:${instanceId}`,
    ]),
  );

  await router.navigate({ to: `/${ENVIRONMENT_ID}/${plain.id}` });
  await expect.element(page.getByText("Answer 0 for z3-plain.")).toBeVisible();
  await expect.element(button).not.toBeInTheDocument();
});

it("shows the artifact popover file browser for ~/.cache/t3-artifacts/<threadId> and opens files in the right panel", async () => {
  resetArtifactHomeCacheForTests();
  const thread = threadWithHistory("z3-shared-artifacts", 1);
  const probePath = `~/.cache/t3-artifacts/${thread.id}`;
  const artifactDir = `/home/testuser/.cache/t3-artifacts/${thread.id}`;
  using _environment = setup([thread]);
  using _browse = answerRpc(WS_METHODS.filesystemBrowse, () =>
    Effect.succeed({
      parentPath: "/home/testuser",
      entries: [],
    }),
  );
  using _meta = answerRpc(WS_METHODS.filesystemGetMetadata, (input: { paths: string[] }) =>
    Effect.succeed({
      entries: input.paths.map((candidate) =>
        candidate === probePath ? { kind: "directory" as const } : null,
      ),
    }),
  );
  using _list = answerRpc(
    WS_METHODS.projectsListEntries,
    (input: { cwd: string; directoryPath?: string }) => {
      if (input.cwd !== artifactDir) return Effect.succeed({ entries: [], truncated: false });
      if (input.directoryPath === "charts") {
        return Effect.succeed({
          entries: [{ path: "charts/latency.html", kind: "file" as const }],
          truncated: false,
        });
      }
      return Effect.succeed({
        entries: [
          { path: "summary.md", kind: "file" as const },
          { path: "charts", kind: "directory" as const },
        ],
        truncated: false,
      });
    },
  );
  using openFile = vi.spyOn(useRightPanelStore.getState(), "openFile");

  await page.viewport(1600, 800);
  const { screen } = await openThread(thread);
  await using _screen = screen;

  const button = page.getByRole("button", { name: "Open thread artifacts" });
  await expect.element(button).toBeVisible();
  await userEvent.click(button);

  await expect.element(page.getByRole("button", { name: "charts" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "summary.md" })).toBeVisible();

  await userEvent.click(page.getByRole("button", { name: "charts" }));
  const nested = page.getByRole("button", { name: "latency.html" });
  await expect.element(nested).toBeVisible();
  await userEvent.click(nested);

  expect(openFile).toHaveBeenCalledWith(
    { environmentId: ENVIRONMENT_ID, threadId: thread.id },
    `${artifactDir}/charts/latency.html`,
  );

  await userEvent.click(button);
  await userEvent.click(page.getByRole("button", { name: "Open artifacts folder in panel" }));
  expect(openFile).toHaveBeenCalledWith(
    { environmentId: ENVIRONMENT_ID, threadId: thread.id },
    artifactDir,
  );
});
