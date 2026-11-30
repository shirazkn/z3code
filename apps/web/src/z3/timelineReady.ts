import { createContext } from "react";

/** A pane's callback for its timeline's first full layout. */
export const TimelineReadyContext = createContext<(() => void) | null>(null);
