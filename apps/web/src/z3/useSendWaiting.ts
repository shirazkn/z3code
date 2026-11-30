import { scopeThreadRef } from "@t3tools/client-runtime/environment";
import { thrownErrorMessage } from "@t3tools/client-runtime/errors";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { RunId, ScopedThreadRef } from "@t3tools/contracts";

import { toastManager } from "../components/ui/toast";
import { m } from "../i18n/messages";
import { newMessageId } from "../lib/utils";
import { readQuietThreadProjection, readThreadShell } from "../state/entities";
import { threadEnvironment } from "../state/threads";
import { useOrchestrationCommand } from "../state/use-orchestration-command";
import { DEFAULT_INTERACTION_MODE } from "../types";
import { joinSteers, waitingMessages } from "./waiting";

/** Runs already interrupted for their waiting messages, which stay pending until the run ends. */
const sentRuns = new Set<RunId>();

/**
 * Interrupts the running turn and sends what waits for it; false when nothing does. The server
 * drops unread steers of an interrupted run, so they are queued first, as one message.
 */
export function useSendWaiting(): (threadRef: ScopedThreadRef) => boolean {
  const startTurn = useOrchestrationCommand(threadEnvironment.startTurn, { reportFailure: false });
  const interruptTurn = useOrchestrationCommand(threadEnvironment.interruptTurn, {
    reportFailure: false,
  });
  return (threadRef) => {
    const projection = readQuietThreadProjection(threadRef)?.projection;
    if (projection === undefined) return false;
    const { run, steers, queued } = waitingMessages(projection);
    if (run === null) return false;
    if (sentRuns.has(run.id)) return true;
    if (steers.length === 0 && !queued) return false;
    const { environmentId, threadId } = threadRef;
    const send = async () => {
      if (steers.length > 0) {
        const joined = joinSteers(steers, (steer) => {
          if (steer.createdBy !== "agent") return null;
          const sender =
            steer.senderThreadId === undefined
              ? undefined
              : readThreadShell(scopeThreadRef(environmentId, steer.senderThreadId))?.title;
          return `the agent in ${sender === undefined ? "another thread" : `thread "${sender}"`}`;
        });
        const started = await startTurn({
          environmentId,
          input: {
            threadId,
            message: { messageId: newMessageId(), role: "user", ...joined },
            runtimeMode: projection.thread.runtimeMode,
            interactionMode: DEFAULT_INTERACTION_MODE,
            dispatchMode: "queue",
          },
        });
        if (started._tag === "Failure") return started;
      }
      return interruptTurn({ environmentId, input: { threadId, runId: run.id, holdQueue: false } });
    };
    sentRuns.add(run.id);
    void send().then((result) => {
      if (result._tag !== "Failure") return;
      sentRuns.delete(run.id);
      if (isAtomCommandInterrupted(result)) return;
      const error = squashAtomCommandFailure(result);
      toastManager.add({
        type: "error",
        title: "Could not send the waiting messages",
        description: thrownErrorMessage(error, m) ?? String(error),
      });
    });
    return true;
  };
}
