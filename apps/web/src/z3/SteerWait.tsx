import { resolveActiveThreadRun } from "@t3tools/client-runtime/state/thread-workflows";
import type { RunId, ScopedThreadRef } from "@t3tools/contracts";

import { useQuietThreadProjection } from "../state/entities";
import { elapsed, runningCommand } from "./QueueWait";
import { isStopping } from "./waiting";

/** Says what an unread steer waits for, and that Esc sends it now. */
export function Z3SteerWait({
  threadRef,
  runId,
}: {
  threadRef: ScopedThreadRef | null;
  runId: RunId | null | undefined;
}) {
  const projection = useQuietThreadProjection(threadRef)?.projection;
  const run = projection === undefined ? null : resolveActiveThreadRun(projection);
  if (
    threadRef === null ||
    projection === undefined ||
    run === null ||
    run.id !== runId ||
    isStopping(projection, run.id)
  ) {
    return <span>Steer · waiting to be read</span>;
  }
  const startedAt = runningCommand(projection, run.id)?.startedAt;
  return (
    <span data-z3-steer-wait className="tabular-nums">
      {startedAt ? (
        <>
          Steer · waits for a command, running{" "}
          <span ref={elapsed(threadRef.environmentId, startedAt)} />
        </>
      ) : (
        "Steer · waiting to be read"
      )}{" "}
      · Esc sends it now
    </span>
  );
}
