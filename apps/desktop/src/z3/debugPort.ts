import * as Option from "effect/Option";

import { resolveDesktopBaseDir } from "../app/DesktopStatePaths.ts";

/**
 * Opt-in DevTools Protocol for inspecting a live app: `<base dir>/debug-port` holds the port.
 * Chromium binds it to 127.0.0.1; any local process that reaches it can run code in the app.
 */
export function enableDebugPortFromFile(input: {
  readonly env: NodeJS.ProcessEnv;
  readonly homeDirectory: string;
  readonly joinPath: (...parts: string[]) => string;
  readonly readFileString: (path: string) => string;
  readonly commandLine: { readonly appendSwitch: (name: string, value: string) => void };
}): { readonly level: "info" | "warning"; readonly message: string } | null {
  const path = input.joinPath(
    resolveDesktopBaseDir({
      homeDirectory: input.homeDirectory,
      joinPath: input.joinPath,
      t3Home: Option.fromUndefinedOr(input.env.T3CODE_HOME),
    }),
    "debug-port",
  );
  let text: string;
  try {
    text = input.readFileString(path).trim();
  } catch {
    return null;
  }
  const port = Number(text);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    return {
      level: "warning",
      message: `[z3] debug port off: ${path} holds "${text}", not a port in 1024-65535`,
    };
  }
  input.commandLine.appendSwitch("remote-debugging-port", String(port));
  return { level: "info", message: `[z3] DevTools Protocol on 127.0.0.1:${port} (${path})` };
}
