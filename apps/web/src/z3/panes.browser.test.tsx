import "~/index.css";

import { createMemoryHistory } from "@tanstack/react-router";
import { MessageId, RunId, TurnItemId } from "@t3tools/contracts";
import { DEFAULT_CLIENT_SETTINGS } from "@t3tools/contracts/settings";
import type * as Context from "effect/Context";
import { expect, it, vi } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";

import { AppRoot } from "~/AppRoot";
import { useComposerDraftStore } from "~/composerDraftStore";
// The route loads ChatView lazily; importing it keeps its first transform out of the test.
import "~/components/ChatView";
import { __setClientSettingsForTests } from "~/hooks/useSettings";
import { getRouter } from "~/router";
import {
  ENVIRONMENT_ID,
  dispatchedCommands,
  installFakeEnvironment,
  threadWithHistory,
  type FakeDriver,
  type FakeThread,
} from "../../test/fakeEnvironment";
import { render } from "../../test/render";
import { activeTab, createLayout, createLeaf, createTab, leaves } from "./layout";
import { useZ3Store } from "./store";
import { adoptZ3Theme } from "./theme";
import { readThemePreference, setAppearanceMode, setTheme } from "~/hooks/useTheme";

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

function setup(
  threads: ReadonlyArray<FakeThread>,
  boringSidebarEnabled = false,
  acceptCommands = false,
) {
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
    boringSidebarEnabled,
    onboardingCompletedAt: "2026-01-01T00:00:00.000Z",
  });
  return installFakeEnvironment(threads, { acceptCommands });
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

const cells = () => [...document.querySelectorAll<HTMLElement>("[data-z3-cell]")];
const focusedIndex = () => cells().findIndex((cell) => cell.hasAttribute("data-focused"));
const composers = () => [
  ...document.querySelectorAll<HTMLElement>('[data-testid="composer-editor"]'),
];
const mode = () => useZ3Store.getState().mode;
const spotlit = () => document.documentElement.hasAttribute("data-z3-mode");
const press = (keys: string) => userEvent.keyboard(keys);

it("pane mode splits, moves focus with the route, swallows other keys, and closes", async () => {
  const thread = threadWithHistory("z3-panes", 1);
  using _environment = setup([thread]);
  await page.viewport(1600, 800);
  const { router, screen } = await openThread(thread);
  await using _screen = screen;
  const threadPath = router.state.location.pathname;
  const firstComposer = composers()[0]!;

  await press("{Control>}p{/Control}");
  expect(mode()).toBe("pane");
  expect(spotlit()).toBe(true);
  await press("z");
  expect(firstComposer.textContent).toBe("");

  await press("c");
  expect(mode()).toBe("normal");
  expect(spotlit()).toBe(false);
  await vi.waitFor(() => expect(composers()).toHaveLength(2));
  expect(focusedIndex()).toBe(1);
  expect(cells()[0]!.contains(firstComposer)).toBe(true);
  await vi.waitFor(() => expect(router.state.location.pathname).toContain("/draft/"));
  const draftPath = router.state.location.pathname;
  const [left, right] = cells().map((cell) => cell.getBoundingClientRect());
  expect(right!.left).toBeCloseTo(left!.right, 0);
  expect(right!.width).toBeCloseTo(left!.width, 0);

  // As in Zellij, a focus move keeps pane mode.
  await press("{Control>}p{/Control}h");
  await vi.waitFor(() => expect(router.state.location.pathname).toBe(threadPath));
  expect(focusedIndex()).toBe(0);
  expect(mode()).toBe("pane");
  await press("{Escape}");
  expect(mode()).toBe("normal");
  await press("{Control>}{ArrowRight}{/Control}");
  await vi.waitFor(() => expect(router.state.location.pathname).toBe(draftPath));
  expect(focusedIndex()).toBe(1);

  await press("{Control>}p{/Control}x");
  await vi.waitFor(() => expect(cells()).toHaveLength(1));
  await vi.waitFor(() => expect(router.state.location.pathname).toBe(threadPath));
  expect(cells()[0]!.contains(firstComposer)).toBe(true);
});

it("a stored tab mounts out of sight at launch, and a key typed right after a switch lands in it", async () => {
  const threads = [threadWithHistory("z3-first", 1), threadWithHistory("z3-second", 1)];
  using _environment = setup(threads);
  const [first, second] = threads.map((thread) =>
    createTab(
      createLeaf({
        kind: "server",
        threadRef: { environmentId: ENVIRONMENT_ID, threadId: thread.id },
      }),
    ),
  );
  useZ3Store.setState({
    layout: { tabs: [first!, second!], activeTabId: first!.id, lastTabId: null },
  });
  await page.viewport(1600, 800);
  const { screen } = await openThread(threads[0]!);
  await using _screen = screen;

  // The unseen tab has its thread, takes no focus and shows nothing.
  await vi.waitFor(() => expect(composers()).toHaveLength(2));
  const [shown, unseen] = composers();
  unseen!.focus();
  expect(document.activeElement).not.toBe(unseen);
  await expect.element(page.getByText("Answer 0 for z3-second.")).not.toBeVisible();

  shown!.focus();
  await press("{Control>}t{/Control}2x");
  expect(unseen!.textContent).toBe("x");
  expect(shown!.textContent).toBe("");
  await expect.element(page.getByText("Answer 0 for z3-second.")).toBeVisible();
});

it("tabs show in the strip, and a thread lives in one pane: opening it again jumps there", async () => {
  const thread = threadWithHistory("z3-tabs", 1);
  using _environment = setup([thread]);
  await page.viewport(1600, 800);
  const { router, screen } = await openThread(thread);
  await using _screen = screen;
  const threadPath = router.state.location.pathname;
  const stripTabs = () => [...document.querySelectorAll("[data-z3-tabs] [data-active-tab]")];
  expect(stripTabs().map((tab) => tab.textContent)).toEqual(["Tab 1"]);

  await press("{Control>}t{/Control}n");
  await vi.waitFor(() =>
    expect(leaves(activeTab(useZ3Store.getState().layout).root)[0]!.target?.kind).toBe("draft"),
  );
  expect(router.state.location.pathname).toContain("/draft/");
  await vi.waitFor(() => expect(stripTabs()).toHaveLength(2));
  expect(stripTabs().map((tab) => tab.getAttribute("data-active-tab"))).toEqual(["false", "true"]);

  // What a sidebar click does: the route names the thread, which tab 1 already shows.
  await router.navigate({ to: threadPath });
  await vi.waitFor(() =>
    expect(stripTabs().map((tab) => tab.getAttribute("data-active-tab"))).toEqual([
      "true",
      "false",
    ]),
  );
  const shown = useZ3Store
    .getState()
    .layout.tabs.flatMap((tab) => leaves(tab.root))
    .filter((leaf) => leaf.target?.kind === "server");
  expect(shown).toHaveLength(1);
  await expect.element(page.getByText("Answer 0 for z3-tabs.")).toBeVisible();

  // By exact name: the sidebar's rows also name the tab.
  await userEvent.click(page.getByRole("button", { name: "Tab 2", exact: true }));
  await vi.waitFor(() => expect(router.state.location.pathname).toContain("/draft/"));
});

it("tab rename starts cleared, reverts on Escape, and stays readable in inverted-tab themes", async () => {
  const thread = threadWithHistory("z3-rename", 1);
  using _environment = setup([thread]);
  await page.viewport(1600, 800);
  const { screen } = await openThread(thread);
  await using _screen = screen;

  adoptZ3Theme();
  const prevTheme = readThemePreference();
  using _restoreTheme = {
    [Symbol.dispose]: () => {
      setTheme(prevTheme);
    },
  };
  const stripTabs = () => [...document.querySelectorAll("[data-z3-tabs] [data-active-tab]")];

  // Rename Tab 1 -> "prep"
  await press("{Control>}t{/Control}r");
  const firstInput = page.getByRole("textbox", { name: "Tab name" });
  await expect.element(firstInput).toHaveFocus();
  expect((firstInput.element() as HTMLInputElement).value).toBe("");
  await press("prep{Enter}");
  await vi.waitFor(() => expect(stripTabs().map((tab) => tab.textContent)).toEqual(["prep"]));
  expect(mode()).toBe("normal");

  // Starting a rename again clears the pre-existing name immediately; Esc reverts to "prep"
  const windowEscapes: boolean[] = [];
  const onWindowKey = (event: KeyboardEvent) => {
    if (event.key === "Escape") windowEscapes.push(event.defaultPrevented);
  };
  window.addEventListener("keydown", onWindowKey);
  using _removeKey = { [Symbol.dispose]: () => window.removeEventListener("keydown", onWindowKey) };

  setAppearanceMode("light");
  setTheme("gelato");
  await press("{Control>}t{/Control}r");
  const secondInput = page.getByRole("textbox", { name: "Tab name" });
  await expect.element(secondInput).toHaveFocus();
  expect((secondInput.element() as HTMLInputElement).value).toBe("");
  for (const [themeId, appearance] of [
    ["gelato", "light"],
    ["gelato", "dark"],
    ["brat", "light"],
    ["brat", "dark"],
  ] as const) {
    setAppearanceMode(appearance);
    setTheme(themeId);
    const style = getComputedStyle(secondInput.element());
    const tabStyle = getComputedStyle(stripTabs()[0]!);
    expect(style.color, `${themeId} ${appearance}`).not.toBe(style.backgroundColor);
    expect(style.color, `${themeId} ${appearance}`).not.toBe(tabStyle.color);
  }

  await press("partial{Escape}");
  await vi.waitFor(() => expect(mode()).toBe("normal"));
  expect(stripTabs().map((tab) => tab.textContent)).toEqual(["prep"]);
  expect(windowEscapes).toEqual([]);
});

it("Esc queues the unread steers as one message, then interrupts the run and lets the queue go on", async () => {
  const thread = threadWithHistory("z3-steer", 1);
  const runId = RunId.make("z3-steer-running");
  const templateRun = thread.runs[0]!;
  const templateUser = thread.items[0]!;
  if (templateUser.type !== "user_message") throw new Error("expected user_message");
  const makeUserItem = (id: string, ordinal: number, text: string) => ({
    ...templateUser,
    id: TurnItemId.make(id),
    runId,
    messageId: MessageId.make(id),
    ordinal,
    text,
  });
  const steer = (id: string, ordinal: number, text: string) => ({
    ...makeUserItem(id, ordinal, text),
    inputIntent: "steer" as const,
    status: "pending" as const,
    completedAt: null,
  });
  const running = {
    ...thread,
    runs: [
      ...thread.runs,
      {
        ...templateRun,
        id: runId,
        ordinal: 2,
        userMessageId: MessageId.make("z3-steer-prompt"),
        status: "running" as const,
        completedAt: null,
      },
    ],
    items: [
      ...thread.items,
      makeUserItem("z3-steer-prompt", 10, "Start"),
      steer("z3-steer-a", 11, "First steer"),
      steer("z3-steer-b", 12, "Second steer"),
    ],
  };
  using _environment = setup([running], false, true);
  await page.viewport(1200, 800);
  const { screen } = await openThread(thread);
  await using _screen = screen;
  await expect.element(page.getByText(/Esc sends it now/).first()).toBeVisible();

  composers()[0]!.focus();
  await press("{Escape}{Escape}");
  await vi.waitFor(() => expect(dispatchedCommands().at(-1)?.type).toBe("run.interrupt"));
  const sent = dispatchedCommands().filter(
    (command) => command.type === "message.dispatch" || command.type === "run.interrupt",
  );
  expect(sent).toMatchObject([
    {
      type: "message.dispatch",
      text: "First steer\n\nSecond steer",
      dispatchMode: { type: "queue_after_active" },
    },
    { type: "run.interrupt", runId, holdQueue: false },
  ]);
});
