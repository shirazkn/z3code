import type { ThreadStructure } from "@t3tools/client-runtime/state/models";
import {
  orchestrationV2RunWorkStartedAt,
  type EnvironmentId,
  type OrchestrationV2Run,
  type RunId,
} from "@t3tools/contracts";
import * as DateTime from "effect/DateTime";

import { formatWorkingTimerNow } from "../components/chat/TimelineWorkGroupRows.logic";
import { tickTextContent } from "../lib/tickTextContent";
import { isStopping } from "./waiting";

export const elapsed = (environmentId: EnvironmentId, start: DateTime.Utc) =>
  tickTextContent(() => formatWorkingTimerNow(DateTime.formatIso(start), environmentId), true);

/** The command that has held the run longest; a message sent into the run waits for it too. */
export const runningCommand = (projection: ThreadStructure, runId: RunId) =>
  projection.turnItems.find(
    (item) =>
      item.runId === runId &&
      item.type === "command_execution" &&
      item.status === "running" &&
      item.startedAt !== null,
  );

/**
 * Says what queued messages wait for: a paused queue, or the running turn and what holds it: an
 * approval or question for the user, or a command, which holds back a message sent into it too.
 */
export function Z3QueueWait({
  environmentId,
  projection,
  activeRun,
  held,
}: {
  environmentId: EnvironmentId;
  projection: ThreadStructure;
  activeRun: OrchestrationV2Run | null;
  held: boolean;
}) {
  if (held) {
    return (
      <p data-z3-queue-wait className="self-end pe-1 text-end text-xs text-muted-foreground">
        Paused: the queue won't start on its own; Send now resumes it
      </p>
    );
  }
  if (activeRun === null) return null;
  if (isStopping(projection, activeRun.id)) {
    return (
      <p data-z3-queue-wait className="self-end pe-1 text-end text-xs text-muted-foreground">
        Sends when the current turn stops
      </p>
    );
  }
  const command = runningCommand(projection, activeRun.id);
  const asksUser = projection.runtimeRequests.some((request) => request.status === "pending");
  return (
    <p
      data-z3-queue-wait
      className="self-end pe-1 text-end text-xs text-muted-foreground tabular-nums"
    >
      Sends when the current turn ends · turn running{" "}
      <span ref={elapsed(environmentId, orchestrationV2RunWorkStartedAt(activeRun))} />
      {asksUser ? " · it waits for your answer" : null}
      {command?.startedAt ? (
        <>
          {" "}
          · in one command for <span ref={elapsed(environmentId, command.startedAt)} />
        </>
      ) : null}{" "}
      · Esc sends it now
    </p>
  );
}
