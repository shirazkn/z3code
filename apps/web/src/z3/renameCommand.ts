import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import type { EnvironmentId, ThreadId } from "@t3tools/contracts";

import { toastManager } from "../components/ui/toast";
import { threadEnvironment } from "../state/threads";
import { useOrchestrationCommand } from "../state/use-orchestration-command";

const RENAME = /^\/rename\s+(\S.*)$/s;

/**
 * `/rename <title>` renames a server thread at once. As a provider command it would run as a turn
 * and queue behind a running one; the adapter gives the native session the new title next turn.
 */
export function useZ3RenameCommand(): (
  environmentId: EnvironmentId,
  threadId: ThreadId,
  prompt: string,
) => boolean {
  const update = useOrchestrationCommand(threadEnvironment.updateMetadata, {
    reportFailure: false,
  });
  return (environmentId, threadId, prompt) => {
    const title = RENAME.exec(prompt.trim())?.[1]?.trim();
    if (!title) return false;
    void update({ environmentId, input: { threadId, title } }).then((result) => {
      if (result._tag === "Failure" && !isAtomCommandInterrupted(result)) {
        const error = squashAtomCommandFailure(result);
        toastManager.add({
          type: "error",
          title: "Failed to rename thread",
          description: error instanceof Error ? error.message : String(error),
        });
      }
    });
    return true;
  };
}
