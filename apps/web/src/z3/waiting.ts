import type { ThreadStructure } from "@t3tools/client-runtime/state/models";
import { resolveActiveThreadRun } from "@t3tools/client-runtime/state/thread-workflows";
import type {
  ChatAttachment,
  OrchestrationMessageContext,
  OrchestrationV2ProjectedTurnItem,
  OrchestrationV2Run,
  OrchestrationV2TurnItem,
  RunId,
} from "@t3tools/contracts";

type UserMessage = Extract<OrchestrationV2TurnItem, { readonly type: "user_message" }>;

const isSteer = (item: UserMessage) =>
  item.inputIntent === "steer" || item.inputIntent === "promoted_queued_to_steer";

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
        item.status === "pending" &&
        isSteer(item),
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

/** Drops the steers that Stop cancelled and a later message carries, with their "Resend it" notices. */
export function withoutResentSteers(
  rows: ReadonlyArray<OrchestrationV2ProjectedTurnItem>,
): ReadonlyArray<OrchestrationV2ProjectedTurnItem> {
  const messages = rows.flatMap(({ item }) => (item.type === "user_message" ? [item] : []));
  const resent = messages.filter(
    (item, index) =>
      item.status === "cancelled" &&
      isSteer(item) &&
      messages.slice(index + 1).some((later) => !isSteer(later) && later.text.includes(item.text)),
  );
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
