# z3code

A fork of [T3 Code](https://github.com/pingdotgg/t3code) `v0.1.15` with Zellij-style panes, tabs and modes, and a theme in the app icon's colors (deep teal, cream, amber). It is a separate Mac app (`com.shirazkn.z3code`, data in `~/.z3code`) and runs beside stock T3 Code.

## Install (Mac, Apple silicon)

```sh
scripts/z3/install-mac.sh
```

It builds `z3code.app` from this checkout, copies it to `/Applications`, signs it ad hoc and opens it. It needs Node 26, pnpm 12 and Rust. Pair a remote T3 server (`0.1.13`) with `t3 pair` there, then Add environment in the app. While it runs, the app sets its Dock icon to the light or the dark z3 icon, as its appearance (System by default) asks; Finder and Launchpad always show the dark one.

To inspect a live app (for example, one that stops taking input), put a port in `~/.z3code/debug-port` and restart the app: it serves the Chrome DevTools Protocol on `127.0.0.1:<port>`, open to any local process. Delete the file and restart to turn it off.

## Workspace

- A tab holds a tiling of panes; a pane shows one thread. A thread is open in at most one pane. A click on a thread in a tab goes to its pane. A click on any other thread opens a menu of the tabs and New tab; Enter on its row opens it in the focused pane.
- The sidebar lists the tabs first, in tab-bar order, each with the threads its panes show. Every other thread stays in one flat list below, without project folders. The sidebar reads the pane layout, so the two cannot differ.
- Move a thread between tabs: drag its sidebar row onto a tab (in the sidebar or the tab bar) or onto + for a new tab, or right-click it and pick Open in tab / Move to tab. It takes a blank pane of that tab, else a new pane. Remove from tab, or a drop on the No tab strip, closes its pane; a tab closes with its last pane.
- A sidebar thread row that is held lifts after 110 ms, to show it can move.
- The dark variants of the built-in themes (T3 Chat, Grove, Ocean, Ember, Iris) have a much darker background (`packages/shared/src/themePalettes.ts`, with boot copies in `apps/web/index.html` and `apps/mobile/generated-uniwind-themes.css`). Their light variants have stronger accent colors and tinted message bubbles and sidebars. In dark mode Ocean's and Ember's chat areas sink to true black over the last 8 rem; Iris and Ember carry a faint glow of their accent over the top 10 rem (`z3.css`). Fades stay quick, never gradual.
- A focus move or a tab switch paints first; the thread views and the route follow in a later render.
- With the sidebar collapsed the tab bar stays 28 px, except beside the macOS window buttons (a window that is not full screen).
- The first launch sets the glass opacity to 50%.
- A pane whose thread has a `~/.cache/t3-artifacts/<threadId>` folder or a Claude artifact shows a window icon in its title bar (`PaneArtifact.tsx`). When the folder exists, a click opens a compact popover file browser for that folder (clicking a file previews it in the right panel; a header action opens the folder in the right panel, and any Claude `Artifact` link appears at the top). When only a Claude artifact exists, a click opens it in the system browser (because claude.ai's bot check fails in the Browser panel) and Alt-click opens it in the Browser panel in the thread's account profile.
- In dark mode the chat area's background drops to true black over its last 32 px at the top and bottom, the top of the tab bar included.
- At launch the tabs nearest the active one load while the page is idle, one pane at a time. The eight tabs shown last stay loaded, so a switch paints at once. A tab not yet seen stays laid out until its timelines are ready (`TimelineReadyContext`), because a list needs its resize events to open at its end; after that, and once seen, it stops layout (`content-visibility`). A hidden thread is not marked read.
- The tab bar is the top row. Tabs are named Tab 1, Tab 2… until you rename them (double-click, or Cmd+T r); hover shows a close button; + opens a tab. While a mode is on, the bar's right end names it and lists its main keys, the key letters in the accent color; Locked shows while the lock is on.
- Each pane has a one-line title bar with its thread. Panel buttons and the project card show on the focused pane only. In a new thread, the project name in the title is the project picker: a search list of the known projects, and Add project.
- Panes draw their text 40% of the way to black or white. In a split a single SVG frame (`PaneFrame.tsx`, geometry in `paneFrameGeometry.ts`) owns the focused pane's perimeter, its four neighbor edge indicators and its 16 px macOS window corners in one local pixel coordinate system covering the 1 px dividers and the 1 px tab-bar hairline, so every seam and edge indicator aligns with zero gaps or double-lines. In a flat theme the focused title bar is inverted too (ink in light mode, a light tone of its color in dark mode). A veil of their own ground fades the other panes (to low contrast in dark mode), and they lose about half their color; a mode fades them further and dims the sidebar. The fade is not `opacity`, which would leave the frosted prompt box no ground to blur. Focus may change only what an element does not pass down (`filter`, a pseudo-element): a variable on the pane would restyle every element in it, and a focus rule that ends in a common tag or attribute restyles each match.
- UI text runs one step under the chat text. Every color comes from the active theme.
- A palette theme (`kida`, `figure8`, `vanisher`, `brat`, `mdvln`, `phoenix`, `vegas`, `moonlight`, `boards`, `gelato`, `louie`; after `z3` in Settings; `palettes.ts`) gives each pane one of its 4 colors, the same set in light and dark. The color fills the pane's ground tint (`kida` and `phoenix` keep one ground for every pane), focus ring and message bubbles, and a vivid tone of it fills the send button; text stays near-black or near-white, and links, file chips and icons take the hue at a readable lightness. Code, cards and hover fills sit a shade off the pane's own ground. The sidebar and tab bar keep the palette's neutral, or a ground of the theme's own (`ground`, `side`). A new pane takes a random one of the colors its tab uses least and keeps it for life; a new tab leads with a color the other tabs lead with least (`paintLeaves` in `layout.ts`). Settings shows a palette theme as a band of its colors on the mode's ground (`components/settings/ThemePreviewCircles.tsx`).
- Each palette theme has a `look` of its own (`looks.ts`) carried across its title bar, focus frame, move hints, prompt box and active tab, so no two read alike. A look has one accent device and uses it the same way everywhere. A move hint is a fold in the frame line itself, in the frame's color and weight; no mark floats off the frame or takes another color. The active tab joins its lead pane's color scope (`paletteCss`): solid-header looks use a pill in that color, while ruled-header looks (`burn`, `mural`, `chart`, `print`, `clipping`) use a subtle 5 px rounded wash with a 1 px hairline edge instead of repeating the pane title bar's fill and bottom rule. Tabs center in the bar above its 1 px rule, and the first starts on the pane frame's left edge, so the tab box lines up with the box below it. The flat looks (`flat`, `poster`, `print`) follow play.date: hard offset shadows with no blur on the prompt box and popups, high contrast, no gradients or grain. The others take their source's material, such as glow (`burn`, `dream`), a glitch fringe (`glitch`) or paper (`chart`):
  - `burn` (`phoenix`): the cover's one red in the 1.5 px frame, a 1.5 px rule under the focused title, a subtle red-tinted 5 px active tab and the send button, over near-black with a fine-grained red glow at the top of each pane and an ember glow round the focused prompt box (dark), or over sunlit paper with black user messages (light). No text sits on the red: the title keeps the pane's own ground, and the tab badge is cream or black. Sharp V folds in the frame mark each neighbor.
  - `glitch` (`kida`): a title bar opposite to its ground, ice on near-black (dark) or black sky on snow (light), with a 1 px frame of the same color and outward chamfered folds. The glitch is one misregistration: the prompt box casts a hard 2 px vermilion copy to its left and a glacier-blue one to its right.
  - `mural` (`figure8`): a hard-edged mural in red, black and chalk on a neutral wall: a white (light) or black (dark) title bar over a 3 px red stripe, a subtle oxblood-tinted 5 px active tab, black (light) or dark mauve (dark) user messages so no text sits on the red, a crisp ink (light) or warm chalk (dark) 1 px frame, and smooth outward arches.
  - `chart` (`vanisher`): a line chart printed on paper: the cover's navy title bar on a 2 px brass horizon, a quiet slate-tinted 5 px active tab (with a brass hairline in dark mode), over slate-navy card with a silver 1 px frame (dark) or toothy chart parchment with a navy frame (light); outward chamfered folds, and a prompt box lifted off the page by a soft paper shadow.
  - `poster` (`brat`): blunt flat poster with a bold 2 px square frame fused to its solid title bar, a solid active tab of the same black (light) or green (dark), hard 3 px shadows of that color, crisp outward square steps, condensed tab labels, one green in every pane, and a clean chalk veil on light inactive panes.
  - `print` (`mdvln`): flat 0-chroma B&W print with one tangerine rule (2.5 px, under the title) and a tangerine sidebar badge, a white (light) or black (dark) title bar, a quiet monochrome 5 px active tab, hard 3 px shadows of that ink, and sharp V folds in the 1.5 px frame.
  - `dream` (`vegas`): twilight violet and apricot glass wash under film grain, one flame neon in the 1.5 px frame, the title hairline and the active tab's ring, smooth glass-lip folds, a glow-tinted pill tab, and a soft glow in the pane's own color round the focused prompt box that stays clear of the frame.
  - `clipping` (`moonlight`): deep jewel-toned nocturnal velvet grounds (sapphire, burgundy, pine, plum), a title bar and 1.5 px frame in each pane's own jewel color over a wine-crimson stamp rule, a subtle jewel-tinted 5 px active tab, and sharp V folds.
  - `faded` (`boards`): bleached near-white teal (light) or deep teal-black (dark) with sparse 16 mm dust, a deep teal title bar, active tab and 2 px mount border of the same color in both modes, and hexagonal crests in the mount.
  - `flat` (`gelato`): full-color grounds, opaque popups, no fades, an inverted title bar, user messages and active tab, a 1.5 px frame in the title bar's own color with round outward arches, and a prompt box outlined and hard-shadowed 3 px in its pane's own color: deep on a light ground, bright on a dark one, never black on a pastel.
  - `gouache` (`louie`): each pane's pigment (lilac, leaf, sand, slate), deep (dark) or washed into white paper (light), with one tone of it in the 2 px rule under the focused title, the 1.5 px frame with soft outward arches, and the active tab's edge; lead-hue sidebar swatches.
- Text comes first: a look draws no pictures or shapes behind text. Its character sits in the title bar, the edges, the sidebar and the colors; a ground carries at most fine grain and a faint glow at its top (`burn`, `dream`, `faded`), and stays near-black or near-white (only `poster` in light mode is a full color).
- A look's textures are drawn once to 2x bitmaps on an `OffscreenCanvas` by `textures.ts` when the theme is first shown: live SVG filters draw again on each raster of a pane, and a tab switch rasters every pane. A look adds no animation, no `filter` or backdrop blur of its own and no repeating gradient; a glow is a static `box-shadow` on the prompt box (the tab row scrolls and would cut a glow on a tab square).
- The first launch selects the z3 theme, the wide chat width and the grouped sidebar; Settings can change them.

## Keys

The keymap is Zellij's default plus the dotfiles' `config.kdl` deltas, with the changes noted below. Its one source is `apps/web/src/z3/keymap.ts`; Settings → Keybindings → Zellij modes lists it.

| Mode (key)             | Keys                                                                                                                                                                                                                           |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Pane (Cmd+P)           | hjkl/arrows focus · p next · ; last · n new (largest pane) · d down · c right · x settle the thread and close the pane · s stash (close the pane, the thread stays open) · f fullscreen · r rename thread                      |
| Tab (Cmd+T)            | hl/jk/arrows switch · n new · x settle every pane's thread and close its pane · s stash every pane (the threads stay open) · r rename · 1–9 go · Tab last · b break pane to new tab · [ ] break pane left/right · Space layout |
| Resize (Cmd+N)         | hjkl/arrows move the pane's border that way (opposite keys undo) · = + − grow/shrink all edges                                                                                                                                 |
| Move (Cmd+H)           | hjkl swap with neighbour · n/Tab next · p previous                                                                                                                                                                             |
| Scroll (Cmd+S)         | jk line · du half page · hl/PageUp/PageDown/Ctrl+F/Ctrl+B page · [ ] previous/next turn · s find · Ctrl+C bottom                                                                                                               |
| Session (Cmd+O)        | w thread palette · c settings                                                                                                                                                                                                  |
| Lock (Caps Lock = F18) | every key goes to the page until Caps Lock again                                                                                                                                                                               |

A tab whose last pane closes closes too; the only tab keeps one empty pane. Esc, Enter or the mode key again return to normal mode. A mode swallows the keys it does not bind.

Normal mode: Globe+arrows (Home/End/PageUp/PageDown) and Ctrl+arrows move between panes. With no pane to the left or right they go to the previous or next tab and enter it at the near edge, so repeated presses walk every pane of every tab; with no pane and no other tab they bring the keyboard back to the focused pane. Alt+N new pane, Alt+[ ] change the tab's layout, Alt+= Alt+− resize, Alt+I Alt+O move the tab, Shift+PageUp/PageDown and Ctrl+Shift+Up/Down page scroll, Cmd+Shift+[ ], Ctrl+[ ] and Globe+[ ] previous/next tab, Cmd+1–9 go to that tab. Option+arrows stay the text field's word moves. Alt keys with nothing to act on do nothing; the page-scroll keys with nothing to act on keep their stock meaning. In a split, the focused pane shows where these moves go: on each side with a neighbor, a 4×32 px sliver of that pane's color overhangs the middle of the shared edge (`neighbor` in `layout.ts`, the keys' own pick). Each direct key has one chord per modifier family (Globe or Ctrl, Cmd, Alt); Globe+arrows arrive as Home/End/PageUp/PageDown; Globe+[ ] is read from the browser's Fn modifier state (`keys.ts`). In a search field, Home, End and Ctrl+arrows stay the field's own keys.

Esc in the prompt box (normal mode): with messages waiting (unread steers or queued), interrupts the turn and sends them at once; the server drops an interrupted run's unread steers, so the client queues their text first (`useSendWaiting.ts`). With none waiting, it stops the thread; with no run, it takes back the latest queued message to edit (Alt+Up does so any time). Stop and Esc close the provider's process, so its background commands end too.

A queued message waits for the running turn to end. Under the queue a line says so, how long the turn has run, and what holds it: a question or approval for you, or the command it is in (which also holds back a message sent into the turn). A paused queue (the server holds one after a stopped turn, among other cases) says it waits for Send now. `/rename <title>` renames the thread at once instead of queuing as a turn.

Stock commands that moved off a mode key: file picker Cmd+Alt+P, new chat Cmd+Shift+O, stash Cmd+Alt+S, open in editor Cmd+Alt+O, new right-panel tab Cmd+Alt+T, previous/next thread Cmd+Alt+[ ], jump to thread Cmd+Alt+1–9. macOS Hide keeps its menu item and loses Cmd+H.

## Adding a palette theme (for agents)

1. Ask the user for the theme's name. Do not choose one.
2. Take the colors from the source itself (cluster its pixels), never from memory. Never name the artwork, album, film or other media that inspired a theme: not in code, comments, commits, docs or anywhere else in the repo. The theme's name may hint at it.
3. Add one `PaletteTheme` to `PALETTE_THEMES` in `apps/web/src/z3/palettes.ts`. Give exactly 4 `hues`: the source's true colors, used in both modes. Each of `light` and `dark` needs a background, a text color and one neutral. Stay inside the source's palette; do not invent extra colors.
   Give it a `look` in `apps/web/src/z3/looks.ts` that suits the source and reads like no other theme's. Draw textures with `texture()`.
4. Raise `THEME_VERSION` in `apps/web/src/z3/theme.ts`, so installed copies update.
5. Run the color check below.

No other file changes. `theme.ts` builds the theme, `paletteCss` writes the CSS that colors the panes, and Settings draws the color strip.

Keep it fast: compare a tab switch and a focus move (raster time in a trace, 4 panes) with `z3` and with the slowest present theme.

## Checking colors (for agents)

Run this after any change to a theme, a palette, a color in `z3.css` or a text color in a component. One theme in one mode proves nothing: every past contrast bug passed in the theme that was checked.

1. Start `vp run dev`. Split a tab into 4 panes. In one, run `window.t3dev.replay("showcase")` and approve its edit; the pane then holds markdown, a code block, a table and status text. Fill the other panes with older threads.
2. With `preview_evaluate`, start `(await import('/src/z3/contrastAudit.ts')).auditContrast()` and poll for its result: a run takes about 15 seconds, and one evaluate call stops at 15. It switches through every theme in light and dark, and lists each visible text under 4.5:1 (3:1 for large text) in the focused pane, the sidebar and the tab bar. Unfocused panes in a split fade by design: in light mode their floor is 3:1, fade included; in dark mode they drop to low contrast and the audit skips them. It then restores the theme.
3. Fix each failure at its source, then run it again until the list is empty.
4. Look at screenshots of a light and a dark theme, and at Settings → Appearance: each light icon must look light.

The audit sees only text on screen. It ignores background gradients, images and gradient-filled (shimmer) text, and skips hover-only and `aria-hidden` text. It reads open shadow roots, so diffs count. Check text it cannot reach, such as error rows, by hand. For a look with a texture or a gradient, sample the screenshot's pixels under each text.

## Checking corners (for agents)

Nested corners share a center: a box inside a rounded box takes the outer radius less the gap between them, and keeps the same gap on both sides of the corner. A plain macOS 26 window, which the Mac app is, rounds its corners at 16 px with a squircle; a box near a window corner takes 16 px less three quarters of the gap.

Run this after a change to a radius, a padding round a rounded box, or a box near the window's edge.

1. In the dev app (set up as in Checking colors), mark the root as the Mac app: `document.querySelector('[data-slot="sidebar-wrapper"]').setAttribute('data-native-window-controls', '')`.
2. Run `(await import('/src/z3/cornerAudit.ts')).auditCorners(16)` in the split, with a menu open, and in Settings. It lists each drawn corner inside a container's curve whose radius or gaps break the rule.
3. Fix each one, or keep it on purpose. Kept: the composer's 16 px corner at a window corner, 12 px in on both sides (a 7 px corner would change the box's look).

The audit sees only elements. Check pseudo-element frames, such as a pane's focus frame at a window corner, in a screenshot.

## Fork layout

- `main` = `v0.1.15` + `z3: app identity` + the z3 commit(s). Remotes: `upstream` (pingdotgg/t3code, never push, never push tags) and `origin`.
- New code lives in `apps/web/src/z3/`. Upstream files carry small edits only:
  - `routes/__root.tsx`: the server's bootstrap thread does not replace the pane that launch shows.
  - `routes/_chat.tsx`: `PaneHost` replaces the one `ThreadRouteView`; `Z3Home` wraps home.
  - `components/ThreadRouteView.tsx`: `passive` (a pane without focus is a background thread and leaves the route alone); `onUnavailable` (a pane drops a thread it cannot show instead of going home); `hidden` (a pane out of sight is a background thread without `inert`, since its tab keeps input out and an `inert` toggle restyles the whole thread).
  - `components/chat/{ChatComposer,ComposerControl,ComposerControlsBar,ComposerPrimaryActions,ComposerAttachmentStrip,ComposerSpeechButton,ProviderModelPicker}.tsx`: the compact composer footer (20px controls, 11px text).
  - `components/ChatView.tsx`: four window-level composer-focus and paste listeners also stand down for a background thread; the window-focus refocus also skips a pane that lost focus before its deferred deactivation ran.
  - `packages/shared/src/keybindings.ts`, `components/ChatView.tsx`, `components/chat/QueuedRunsControl.tsx`: Esc on `thread.stop`. `packages/client-runtime/src/operations/commands.ts`: `holdQueue` on an interrupt; `state/entities.ts`: `readQuietThreadProjection`; `components/chat/ThreadTimeline.tsx`: `withoutResentSteers`; `components/chat/TimelineUserMessageRow.tsx`: `Z3SteerWait` and `useSteerWaiting` on an unread steer (including ACP steers with no later provider step yet); `components/chat/MessagesTimeline.logic.ts`: keeps assistant replies in steered turns visible instead of folding them inside `Worked for` / `Continued for`.
  - `state/server.ts`: `remapStockKeys` on the app's keybinding list.
  - `components/chat/MessagesTimeline.tsx`: `data-chat-empty` on the empty-thread hint, which panes hide; `TimelineReadyContext` once the list has laid out.
  - `components/chat/ThreadVisitWatermark.tsx`: a thread out of sight is not visited.
  - `components/RightPanelTabs.tsx`, `components/chat/timelineViewport.ts`: window-level keys stand down for a background thread.
  - `components/chat/useFocusComposerOnThreadOpen.ts`: focus stays in a tab's rename field, out of the way of a drag that selects text, out of unfocused panes, and out of an embed already focused in the pane.
  - `components/files/BrowserDocumentFrame.tsx`, `components/files/FilePreviewPanel.tsx`, `components/chat/HtmlRenderDialog.tsx`, `components/chat/HtmlRenderFrame.tsx`: `HtmlRenderDocument` forwards z3's shortcuts out of sandboxed embeds (outside modal dialogs), `HtmlRenderDialog` suspends Electron subframe forwarding while open, `HtmlRenderFrame` keeps a sticky top-right `Reload` + `Open full screen` toolbar reachable inside tall embeds, and `WorkspaceBrowserPreview` prepares file-previewed HTML that uses T3 theme variables or local media paths (`z3/htmlFilePreview.ts`, `z3/usePreparedHtmlFilePreview.ts`) into a themed, image-resolved `srcDoc` frame with native image zoom, media `Copy full path` on right-click, shortcut forwarding, and scroll restoration (`apps/desktop/src/electron/ElectronProtocol.ts` adds `data:` to `media-src` for embedded data videos).
  - `packages/contracts/src/ipc.ts`, `apps/desktop/src/{ipc,preload.ts,window/HostKeyShortcuts.ts,window/DesktopWindow.ts,window/ContextMenuMediaPath.ts,preview/Manager.ts}`: Electron returns native keyboard focus to the host main frame when leaving an embed, forwards z3's shortcuts out of subframes and preview webviews, and offers `Copy Path` (for media tagged with `data-path`/`data-source-path`/`data-file-path` or absolute `title`) and `Copy Video URL` (for remote videos) in its context menu.
  - `components/chat/useProviderWorkspaceSnapshotRefresh.ts`: a key in one composer does not re-render the others.
  - `components/chat/TimelineWorkGroupRows.tsx`: the working row label (`Z3Working`).
  - `main.tsx`: `z3/firstKeyListener` loads first, so a mode sees every key before stock listeners.
  - `appInit.tsx`: `adoptZ3Theme`.
  - `hooks/useDefaultTheme.ts`: a server default of the stock theme selects the z3 theme.
  - `apps/desktop/src/window/DesktopApplicationMenu.ts`: Hide without Cmd+H.
  - `vite.config.ts`: `apps/web/src/z3/**` is exempt from the translation lint.
  - `components/ChatView.browser.test.tsx`: its stash chord moved off the mode keys; a deleted thread's pane starts a new thread instead of going Home.
  - `components/settings/KeybindingsSettings.tsx`: the Zellij modes section.
  - `components/AppSidebarLayout.tsx`: `data-native-window-controls` on the sidebar wrapper.
  - `components/chat/ComposerAttachmentStrip.tsx`: also the fainter attach icon.
  - `scripts/lib/brand-assets.ts`, `apps/desktop/scripts/electron-launcher.mjs`, `components/T3AppIcon.tsx`, `apps/web/public/*`: the z3 icon. Its sources are `assets/z3/app-icon.svg` and `app-icon-small.svg` (32 px and below); `scripts/z3/render-icons.sh` renders every size.
  - `components/sidebar/SidebarChrome.tsx`: the Z3 wordmark (`z3/Z3Wordmark.tsx`) in place of T3's.
  - `apps/desktop/src/window/DesktopWindow.ts`: installs `z3/inputWatchdog.ts`, a macOS workaround for [electron/electron#56084](https://github.com/electron/electron/issues/56084) (input stops reaching the page until a reload). TODO: delete it once Electron ships a fix; check that issue when you bump Electron.
  - `components/Sidebar.tsx`: the tab groups (`z3/SidebarTabs.tsx`) lead the thread list and take their threads out of the stock rows; a drag onto a tab counts as a drag out of the list; the thread menu gets the tab entries; a click on a thread outside tabs opens the tab menu, reading the tabs at click time (`readSidebarTabs`) so the row handler stays stable across tab switches; the grouped sidebar lists threads flat (`FLAT_THREAD_LIST`). A drag of a tab's thread never reorders the stock list.
  - `components/ui/tooltip.tsx`: a tooltip opens on focus only after a key that moves focus. `components/chat/ThreadDetailsCard.tsx`: the popup takes focus itself, not its first control.
  - `components/settings/ThemePreviewCircles.tsx`: a palette theme's icon is a band of its colors on the mode's ground.
  - `knip.jsonc`: `z3/contrastAudit.ts` and `z3/cornerAudit.ts` are entries, since only agents import them.
  - `components/chat/ChatHeader.tsx`, `components/chat/DraftHeroHeadline.tsx`: a new thread's pane title is the project picker.
  - `components/T3Wordmark.tsx`, `branding.ts`: the Z3 mark and the app name.
  - `components/settings/ThemeSettings.tsx`: the color scheme previews' corners.
  - `rightPanelStore.ts`: thread details start collapsed; the store keeps only threads the user opened. `components/chat/ThreadDetails{Card,Panel}.browser.test.tsx` open them first.
  - `lib/diffRendering.ts`: diff counts, the unmodified-lines separator and the dark code theme's gray tokens take readable colors.
  - `components/chat/QueuedRunsControl.tsx`: the queue's wait line (`z3/QueueWait.tsx`).
  - `components/chat/useComposerSend.ts`: `/rename <title>` renames the thread (`z3/renameCommand.ts`).
  - `components/chat/MessagesTimeline.tsx`: `--z3-composer-inset`, so the scrollbar track ends above the composer.
- Update: `git fetch upstream --tags && git merge <new tag>` (or `git rebase --onto <new tag> v0.1.15 main`), then run `vp run typecheck` in `apps/web` and `vp test run src/z3` (unit and browser). Keep the base tag equal to the server version you pair with. On a Linux server whose user service `t3code.service` runs T3, `scripts/z3/pin-server.sh <version>` moves it to that release once no agent turn runs, after it copies the database to `statev2.before-<version>`.
