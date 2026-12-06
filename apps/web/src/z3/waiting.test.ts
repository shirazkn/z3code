import type { ThreadStructure } from "@t3tools/client-runtime/state/models";
import { RunId, TurnItemId, type OrchestrationV2ProjectedTurnItem } from "@t3tools/contracts";
import { expect, it } from "vite-plus/test";

import { isSteerWaiting, joinSteers, waitingMessages, withoutResentSteers } from "./waiting";

const row = (item: Record<string, unknown>) =>
  ({ item }) as unknown as OrchestrationV2ProjectedTurnItem;
const message = (id: string, text: string, inputIntent: string, status = "completed") =>
  row({ type: "user_message", id, text, inputIntent, status, attachments: [] });
const notice = (id: string, text: string) =>
  row({
    type: "system_notice",
    id,
    title: "Steer delivery not confirmed",
    message: `Resend it if needed: "${text}"`,
  });
const shown = (rows: ReadonlyArray<OrchestrationV2ProjectedTurnItem>) =>
  withoutResentSteers(rows).map(({ item }) => item.id);

it("hides a cancelled steer and its notice once a later message carries it", () => {
  const rows = [
    message("a", "Fix it", "steer", "cancelled"),
    notice("a-notice", "Fix it"),
    message("b", "Lost", "steer", "cancelled"),
    notice("b-notice", "Lost"),
    message("c", "Read", "steer"),
    message("d", "Fix it\n\nRead", "turn_start"),
  ];
  expect(shown(rows)).toEqual(["b", "b-notice", "c", "d"]);
  expect(shown(rows.slice(0, 4))).toEqual(["a", "a-notice", "b", "b-notice"]);
});

it("joins steers in order and says whose message is not the user's", () => {
  const steers = [message("a", "Mine", "steer"), message("b", "Theirs", "steer")].map(
    ({ item }) => item,
  ) as unknown as Parameters<typeof joinSteers>[0];
  const joined = joinSteers(steers, (steer) => (steer.text === "Theirs" ? "the agent" : null));
  expect(joined).toEqual({ text: "Mine\n\n[Message from the agent]\nTheirs", attachments: [] });
});

it("treats an ACP-completed steer on an active run as waiting until a later provider step starts", () => {
  const runId = RunId.make("run-active");
  const steerId = TurnItemId.make("steer-acp");
  const baseProjection = (turnItems: ReadonlyArray<Record<string, unknown>>) =>
    ({
      runs: [{ id: runId, status: "running", ordinal: 1 }],
      turnItems,
    }) as unknown as ThreadStructure;

  const beforeStep = baseProjection([
    {
      type: "user_message",
      id: "prompt",
      runId,
      ordinal: 1,
      inputIntent: "turn_start",
      status: "completed",
      text: "Go",
      attachments: [],
    },
    { type: "command_execution", id: "cmd-1", runId, ordinal: 2, status: "running" },
    {
      type: "user_message",
      id: steerId,
      runId,
      ordinal: 3,
      inputIntent: "steer",
      status: "completed",
      text: "Stop that",
      attachments: [],
    },
  ]);
  expect(isSteerWaiting(beforeStep, runId, steerId)).toBe(true);
  expect(waitingMessages(beforeStep).steers.map((s) => s.id)).toEqual([steerId]);

  const afterStep = baseProjection([
    ...beforeStep.turnItems,
    { type: "reasoning", id: "r-1", runId, ordinal: 4, status: "running" },
  ]);
  expect(isSteerWaiting(afterStep, runId, steerId)).toBe(false);
  expect(waitingMessages(afterStep).steers).toEqual([]);
});

it("hides an unacted completed steer once a later turn carries it, but keeps acted-on steers", () => {
  const run1 = RunId.make("run-1");
  const run2 = RunId.make("run-2");
  const rows = [
    row({
      type: "user_message",
      id: "acted",
      runId: run1,
      ordinal: 1,
      inputIntent: "steer",
      status: "completed",
      text: "Old",
      attachments: [],
    }),
    row({
      type: "assistant_message",
      id: "reply",
      runId: run1,
      ordinal: 2,
      status: "completed",
      text: "Done",
    }),
    row({
      type: "user_message",
      id: "unacted",
      runId: run1,
      ordinal: 3,
      inputIntent: "steer",
      status: "completed",
      text: "Missed",
      attachments: [],
    }),
    row({
      type: "user_message",
      id: "resent",
      runId: run2,
      ordinal: 1,
      inputIntent: "turn_start",
      status: "completed",
      text: "Old\n\nMissed",
      attachments: [],
    }),
  ];
  expect(shown(rows)).toEqual(["acted", "reply", "resent"]);
});
