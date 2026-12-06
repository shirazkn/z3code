import type { ThreadStructure } from "@t3tools/client-runtime/state/models";
import { resolveActiveThreadRun } from "@t3tools/client-runtime/state/thread-workflows";
import type {
  ChatAttachment,
  OrchestrationMessageContext,
  OrchestrationV2ProjectedTurnItem,
  OrchestrationV2Run,
  OrchestrationV2TurnItem,
  RunId,
  TurnItemId,
} from "@t3tools/contracts";

type UserMessage = Extract<OrchestrationV2TurnItem, { readonly type: "user_message" }>;

const isSteer = (item: UserMessage) =>
  item.inputIntent === "steer" || item.inputIntent === "promoted_queued_to_steer";

type TurnItemShape = Pick<OrchestrationV2TurnItem, "type" | "runId" | "ordinal">;

// Items emitted by the provider once it has started acting on a turn or steer.
const isProviderActivityItem = (item: Pick<OrchestrationV2TurnItem, "type">) =>
  item.type !== "user_message" &&
  item.type !== "system_notice" &&
  item.type !== "run_interrupt_request" &&
  item.type !== "run_interrupt_result" &&
  item.type !== "checkpoint";

const hasLaterProviderActivity = (
  items: ReadonlyArray<TurnItemShape>,
  runId: RunId,
  ordinal: number,
) =>
  items.some(
    (item) => item.runId === runId && item.ordinal > ordinal && isProviderActivityItem(item),
  );

/** True when a steer on an active run is still unread (explicitly pending, or ACP-acked with no step yet). */
export function isSteerWaiting(
  projection: ThreadStructure,
  runId: RunId,
  steerId: TurnItemId,
): boolean {
  const activeRun = resolveActiveThreadRun(projection);
  if (activeRun === null || activeRun.id !== runId) return false;
  const steer = projection.turnItems.find(
    (item): item is UserMessage =>
      item.id === steerId && item.type === "user_message" && item.runId === runId && isSteer(item),
  );
  if (steer === undefined) return false;
  if (steer.status === "pending") return true;
  if (steer.status !== "completed") return false;
  return !hasLaterProviderActivity(projection.turnItems, runId, steer.ordinal);
}

/** What waits for the thread's running turn: steers the agent has not read, and queued messages. */
export function waitingMessages(projection: ThreadStructure): {
  readonly run: OrchestrationV2Run | null;
  readonly steers: ReadonlyArray<UserMessage>;
  readonly queued: boolean;
} {
  const run = resolveActiveThreadRun(projection);
  if (run === null) return { run, steers: [], queued: false };
  return {
    run,
    steers: projection.turnItems.filter(
      (item): item is UserMessage =>
        item.type === "user_message" &&
        item.runId === run.id &&
        isSteer(item) &&
        (item.status === "pending" ||
          (item.status === "completed" &&
            !hasLaterProviderActivity(projection.turnItems, run.id, item.ordinal))),
    ),
    queued: projection.runs.some((other) => other.status === "queued" && other.queueHeld !== true),
  };
}

/** Stop, or Esc, reached the run. */
export const isStopping = (projection: ThreadStructure, runId: RunId) =>
  projection.turnItems.some(
    (item) => item.type === "run_interrupt_request" && item.runId === runId,
  );

/** The steers as one message. A message that is not the user's own says whose it is. */
export function joinSteers(
  steers: ReadonlyArray<UserMessage>,
  senderName: (steer: UserMessage) => string | null,
): {
  readonly text: string;
  readonly attachments: ReadonlyArray<ChatAttachment>;
  readonly context?: OrchestrationMessageContext;
} {
  const records = new Map(
    steers.flatMap((steer) =>
      (steer.context?.records ?? []).map((record) => [record.contextId, record] as const),
    ),
  );
  return {
    text: steers
      .map((steer) => {
        const sender = senderName(steer);
        return sender === null ? steer.text : `[Message from ${sender}]\n${steer.text}`;
      })
      .join("\n\n"),
    attachments: steers.flatMap((steer) => steer.attachments),
    ...(records.size === 0 ? {} : { context: { version: 1, records: [...records.values()] } }),
  };
}

/** Drops the steers that Stop cancelled (or ACP left unacted on) and a later message carries, with notices. */
export function withoutResentSteers(
  rows: ReadonlyArray<OrchestrationV2ProjectedTurnItem>,
): ReadonlyArray<OrchestrationV2ProjectedTurnItem> {
  const allItems = rows.map(({ item }) => item);
  const messages = allItems.filter((item): item is UserMessage => item.type === "user_message");
  const resent = messages.filter((item, index) => {
    if (!isSteer(item)) return false;
    const unacted =
      item.status === "cancelled" ||
      (item.status === "completed" &&
        item.runId != null &&
        typeof item.ordinal === "number" &&
        !hasLaterProviderActivity(allItems, item.runId, item.ordinal));
    if (!unacted) return false;
    return messages
      .slice(index + 1)
      .some((later) => !isSteer(later) && later.text.includes(item.text));
  });
  if (resent.length === 0) return rows;
  const ids = new Set<string>(resent.map((item) => item.id));
  return rows.filter(
    ({ item }) =>
      !ids.has(item.id) &&
      !(
        item.type === "system_notice" &&
        item.title === "Steer delivery not confirmed" &&
        resent.some((steer) => item.message.endsWith(`"${steer.text}"`))
      ),
  );
}
