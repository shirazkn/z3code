import { HintKeys } from "./ArrowKeys";
import { PlusIcon, XIcon } from "lucide-react";

import { useComposerHandleContext } from "../composerHandleContext";
import { isElectron } from "../env";
import { cn } from "../lib/utils";
import { COLLAPSED_SIDEBAR_TITLEBAR_INSET_CLASS } from "../workspaceTitlebar";
import { activateTabById, closeTabById, renameActiveTab, runAction } from "./actions";
import { MODE_BAR, type Mode } from "./keymap";
import { leaves, type Layout, type Tab } from "./layout";
import { tabDropProps, tabLabel } from "./SidebarTabs";
import { setMode, useZ3Store } from "./store";

const MODE_NAME: Partial<Record<Mode, string>> = {
  locked: "Locked",
  pane: "Pane",
  tab: "Tab",
  resize: "Resize",
  move: "Move",
  scroll: "Scroll",
  session: "Session",
};

function TabRenameInput({ placeholder }: { placeholder: string }) {
  const composer = useComposerHandleContext();
  return (
    <input
      aria-label="Tab name"
      autoFocus
      defaultValue=""
      placeholder={placeholder}
      className="mx-4 w-28 min-w-0 rounded-full bg-background px-2 text-(color:--foreground) caret-(color:--foreground) outline-none ring-1 ring-ring ring-inset placeholder:text-(color:--foreground) placeholder:opacity-45 selection:bg-primary selection:text-primary-foreground"
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return;
        if (event.key !== "Enter" && event.key !== "Escape") return;
        event.preventDefault();
        event.stopPropagation();
        if (event.key === "Enter") renameActiveTab(event.currentTarget.value);
        setMode("normal");
        composer?.current?.focusAtEnd();
      }}
      onBlur={() => {
        if (useZ3Store.getState().mode === "renameTab") setMode("normal");
      }}
    />
  );
}

// All-caps text sits on its cap height, so it centers optically; it would clip descenders.
const CAPS_TRIM = "[text-box:trim-both_cap_alphabetic]";

const scrollTabIntoView = (tab: HTMLElement | null) =>
  tab?.scrollIntoView({ inline: "nearest", block: "nearest" });

function TabItem({ tab, index, active }: { tab: Tab; index: number; active: boolean }) {
  const renaming = useZ3Store((state) => active && state.mode === "renameTab");
  const label = tabLabel(tab.name, index);
  return (
    <div
      data-active-tab={active}
      data-z3-hue={leaves(tab.root)[0]?.hue}
      {...tabDropProps(tab.id)}
      className={cn(
        "group/tab relative flex h-4.5 min-w-14 max-w-40 shrink items-center rounded-full",
        isElectron && "[-webkit-app-region:no-drag]",
        active
          ? "bg-foreground/10 text-foreground"
          : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
      )}
    >
      <button
        type="button"
        aria-label={`Close ${label}`}
        className="absolute start-0 hidden size-4.5 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/10 hover:text-foreground focus-visible:flex group-hover/tab:flex"
        onClick={() => closeTabById(tab.id)}
      >
        <XIcon className="size-3" />
      </button>
      {renaming ? (
        <TabRenameInput key={tab.id} placeholder={label} />
      ) : (
        <button
          type="button"
          ref={active ? scrollTabIntoView : undefined}
          className="flex h-full min-w-0 flex-1 cursor-pointer items-center justify-center rounded-full px-5 outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset"
          onClick={() => activateTabById(tab.id)}
          // The first click of the two shows the tab; its focus request would end the rename.
          onDoubleClick={() => useZ3Store.setState({ mode: "renameTab", focusRequest: null })}
        >
          <span className="truncate leading-4">{label}</span>
        </button>
      )}
    </div>
  );
}

/** The mode's name and main keys, shown while a mode is on; Zellij's status bar, in one line. */
function ModeLabel() {
  const mode = useZ3Store((state) => state.mode);
  const name = MODE_NAME[mode];
  if (name === undefined) return null;
  const hints = mode in MODE_BAR ? MODE_BAR[mode as keyof typeof MODE_BAR] : [];
  return (
    <div data-z3-mode-label className="flex min-w-0 shrink items-center gap-2">
      <span
        className={cn(
          "shrink-0 rounded-sm bg-primary px-1.5 py-1 font-semibold text-3xs text-primary-foreground uppercase tracking-wider",
          CAPS_TRIM,
        )}
      >
        {name}
      </span>
      <span className="flex h-[1lh] min-w-0 flex-wrap gap-x-2.5 gap-y-4 overflow-hidden whitespace-nowrap text-muted-foreground leading-none">
        {hints.map(([keys, action]) => (
          <span key={keys}>
            <b className="font-semibold text-primary">
              <HintKeys keys={keys} />
            </b>{" "}
            {action}
          </span>
        ))}
      </span>
    </div>
  );
}

/** The window's top row: the tabs, and the mode while one is on. */
export function TabStrip({ layout }: { layout: Layout }) {
  return (
    <div
      data-z3-tabs
      className={cn(
        "relative flex shrink-0 items-center gap-1 pe-3 text-2xs",
        isElectron && "drag-region",
        COLLAPSED_SIDEBAR_TITLEBAR_INSET_CLASS,
      )}
    >
      <div className="flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none]">
        {layout.tabs.map((tab, index) => (
          <TabItem key={tab.id} tab={tab} index={index} active={tab.id === layout.activeTabId} />
        ))}
      </div>
      <button
        type="button"
        aria-label="New tab"
        {...tabDropProps("new")}
        className={cn(
          "flex size-4.5 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/5 hover:text-foreground",
          isElectron && "[-webkit-app-region:no-drag]",
        )}
        onClick={() => runAction({ do: "newTab" })}
      >
        <PlusIcon className="size-3.5" />
      </button>
      <div className="ms-auto flex min-w-0 shrink-[999] justify-end ps-4">
        <ModeLabel />
      </div>
    </div>
  );
}
