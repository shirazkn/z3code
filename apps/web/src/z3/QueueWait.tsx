import type { ThreadStructure } from "@t3tools/client-runtime/state/models";
import {
  orchestrationV2RunWorkStartedAt,
  type EnvironmentId,
  type OrchestrationV2Run,
} from "@t3tools/contracts";
import * as DateTime from "effect/DateTime";

import { formatWorkingTimerNow } from "../components/chat/TimelineWorkGroupRows.logic";
import { tickTextContent } from "../lib/tickTextContent";

const elapsed = (environmentId: EnvironmentId, start: DateTime.Utc) =>
  tickTextContent(() => formatWorkingTimerNow(DateTime.formatIso(start), environmentId), true);

/**
 * Says what queued messages wait for: the running turn, and what holds that turn: an approval or
 * question for the user, or a command, which holds back a message sent into the turn as well.
 */
export function Z3QueueWait({
  environmentId,
  projection,
  activeRun,
}: {
  environmentId: EnvironmentId;
  projection: ThreadStructure;
  activeRun: OrchestrationV2Run;
}) {
  const command = projection.turnItems.findLast(
    (item) =>
      item.runId === activeRun.id &&
      item.type === "command_execution" &&
      item.status === "running" &&
      item.startedAt !== null,
  );
  const asksUser = projection.runtimeRequests.some((request) => request.status === "pending");
  return (
    <p data-z3-queue-wait className="self-end pe-1 text-xs text-muted-foreground tabular-nums">
      Sends when the current turn ends · turn running{" "}
      <span ref={elapsed(environmentId, orchestrationV2RunWorkStartedAt(activeRun))} />
      {asksUser ? " · it waits for your answer" : null}
      {command?.startedAt ? (
        <>
          {" "}
          · in one command for <span ref={elapsed(environmentId, command.startedAt)} />
        </>
      ) : null}
    </p>
  );
}
