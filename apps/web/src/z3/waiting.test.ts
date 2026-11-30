import type { OrchestrationV2ProjectedTurnItem } from "@t3tools/contracts";
import { expect, it } from "vite-plus/test";

import { joinSteers, withoutResentSteers } from "./waiting";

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
