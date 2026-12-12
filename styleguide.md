# Flatbed: style guide

Companion to `prd.md`. Version 1.0, 11 December 2026.

This document defines how Flatbed looks and how its interface behaves at the level of components. It carries over the look of Chord (the Lantern Paper and Lantern Ink palettes, warm neutrals, one brown accent) and fixes the contrast problems found in Chord's reviews, so both products can share one set of tokens.

Every color pair listed in [section 3](#3-color) was calculated with the WCAG 2 contrast formula. If a value is changed, recalculate the pairs that use it.

**One caveat.** Chord's shipped typefaces and corner radii were judged from screenshots, not from its code. Where Chord's actual values differ from sections 4 and 6, use Chord's, as long as the rules in [section 12](#12-accessibility-rules) still pass.

## 1. Design intent

**Neo-industrial** here means the look of a well-kept workshop or drafting room: warm paper and ink, hard structure, engraved labels, and tools that do one job each.

| It is | It is not |
| --- | --- |
| Warm neutrals: paper, card, graphite, umber | Cold blue-grey or pure black and white |
| Flat surfaces separated by hairlines | Shadows, glass, blur, gradients |
| Small uppercase monospace labels, like equipment plates | Decorative type |
| One accent color with one job | Several bright colors competing |
| Dense, aligned, calm | Sparse and oversized, or cramped and outlined everywhere |
| Visible state: you can always see what is selected and where focus is | State shown by a faint tint only |

**The signature element** is the label plate: a 12 pixel uppercase monospace label used for section headings in the panels and for artboard names on the canvas. It is the one distinctive detail. Everything around it stays quiet.

**The content is the color.** The board will hold mockups of every color. The interface around it stays neutral so it never competes with what the agent drew.

## 2. Principles

1. **The canvas comes first.** Panels are narrow and can be closed. Nothing floats over the canvas except one toolbar.
2. **One accent, one signal.** Brown (tan in the dark theme) marks primary actions and the active navigation item. Orange marks where you are on the canvas: the selection. Nothing else uses them.
3. **State is never color alone.** Selected rows have a marker bar. Selected canvas items change line style and gain corner marks. Status pills have text.
4. **Hairlines for structure, boundaries for controls.** Panels and rows are divided by a light separator. Only things you can type in or press get the stronger boundary line.
5. **Machine text is monospace.** IDs, sizes, coordinates, zoom, revision numbers, tokens, and label plates. Everything a person reads as language is in the sans typeface.
6. **Nothing moves unless you asked.** Live updates change content in place. The viewport and focus stay where they are.

## 3. Color

### 3.1 Core tokens

| Token | Paper (light) | Ink (dark) | Use |
| --- | --- | --- | --- |
| `--canvas` | `#e6dfd5` | `#141210` | The board background |
| `--rail` | `#ede5db` | `#1b1816` | The far-left rail |
| `--panel` | `#f8f4ee` | `#211c19` | Sidebar, inspector, pages, settings |
| `--raised` | `#fffdf9` | `#28231f` | Inputs, menus, dialogs, the canvas toolbar, cards |
| `--hover` | `#ece4d9` | `#2c2622` | Pointer hover on rows and ghost buttons, on panel and raised surfaces |
| `--selected` | `#e2d8cb` | `#3a322c` | Selected row fill, always with a marker. Also hover on the rail. |
| `--separator` | `#bfb6ab` | `#544c45` | Hairlines between panels, sections, and rows |
| `--boundary` | `#77706a` | `#8c8178` | Borders of inputs, secondary buttons, segmented controls, menus |
| `--ink` | `#27211d` | `#f1e9df` | Primary text and icons |
| `--ink-muted` | `#5e544d` | `#c6b8ad` | Secondary text, placeholder text, inactive icons |
| `--ink-disabled` | `#8f857d` | `#81776f` | Disabled text and icons only |
| `--accent` | `#694b37` | `#d8b08a` | Primary button fill, links, active rail icon, selected-row marker, active tab line |
| `--accent-hover` | `#573d2c` | `#e6c4a3` | Primary button hover |
| `--on-accent` | `#ffffff` | `#1b1816` | Text and icons on accent fills |
| `--signal` | `#c24400` | `#ff7a3d` | Canvas selection, link-arrival emphasis, unread and "new" dots |
| `--focus` | `#27211d` | `#f1e9df` | Keyboard focus ring |
| `--scrim` | `rgb(39 33 29 / 0.45)` | `rgb(0 0 0 / 0.6)` | Behind dialogs and drawers |

### 3.2 Status tokens

Used only for status pills, banners, and inline messages. Each is a text color on its own tint.

| Status | Paper text / tint | Ink text / tint | Meaning |
| --- | --- | --- | --- |
| OK | `#24553e` / `#e2eee6` | `#b6e9ca` / `#253c31` | Live, connected, done |
| Info | `#314d60` / `#e3e9ee` | `#b9d6ea` / `#263843` | Agent labels, "Updated", "New", working |
| Warning | `#6f4500` / `#f6e7c8` | `#f2d08a` / `#3f3219` | Needs input, expiring token, paused |
| Danger | `#9b2c1f` / `#f7e1dc` | `#f5b8ad` / `#4a2520` | Errors, destructive confirmation |

The destructive button is a solid fill: `#9b2c1f` with white text in Paper, `#f5b8ad` with `#1b1816` text in Ink.

### 3.3 Artboard colors

An agent picks one of eight named colors for an artboard. Each name maps to a value per theme so that the outline and the label both pass on the canvas.

| Name | Paper | Ratio on canvas | Ink | Ratio on canvas |
| --- | --- | --- | --- | --- |
| `magenta` | `#a8105e` | 5.47 | `#ff6fae` | 7.24 |
| `blue` | `#1d55b8` | 5.22 | `#7aa8ff` | 7.90 |
| `green` | `#1f6b3a` | 4.93 | `#6fd08c` | 9.86 |
| `amber` | `#8a5200` | 4.83 | `#f0b24a` | 9.94 |
| `violet` | `#6a3cb0` | 5.50 | `#b99cff` | 8.24 |
| `teal` | `#0d6470` | 5.17 | `#5fd0d6` | 10.22 |
| `red` | `#b02a1e` | 4.97 | `#ff8370` | 7.77 |
| `slate` (default) | `#4a5560` | 5.75 | `#aab4bf` | 8.89 |

All sixteen values are at least 4.5:1 on `--canvas` (label text) and at least 5.8:1 on `--panel` (the swatch in the layers tree). The color is never the only identifier: the artboard's name is always beside it.

### 3.4 Measured contrast

Text needs 4.5:1. Control boundaries, meaningful icons, focus rings, and selection indicators need 3:1. Separators have no minimum; the design target is about 1.4:1 to 2.2:1.

**Paper**

| Foreground | canvas | rail | panel | raised | hover | selected | Needed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `--ink` | 12.02 | 12.74 | 14.50 | 15.64 | 12.61 | 11.29 | 4.5 |
| `--ink-muted` | 5.57 | 5.90 | 6.72 | 7.25 | 5.85 | 5.23 | 4.5 |
| `--accent` (as text or icon) | 5.97 | 6.32 | 7.20 | 7.76 | 6.26 | 5.60 | 4.5 |
| `--signal` (non-text) | 3.85 | 4.08 | 4.65 | 5.02 | 4.04 | 3.62 | 3 |
| `--boundary` (non-text) | 3.68 | 3.91 | 4.45 | 4.80 | 3.87 | 3.46 | 3 |
| `--separator` | 1.51 | 1.60 | 1.83 | 1.97 | 1.59 | 1.42 | none |

`--on-accent` on `--accent`: 7.89. On `--accent-hover`: 9.96. Status text on its tint: OK 7.20, Info 7.27, Warning 6.80, Danger 6.04. Danger text directly on any surface: at least 5.38. White on the destructive fill: 7.57.

**Ink**

| Foreground | canvas | rail | panel | raised | hover | selected | Needed |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `--ink` | 15.54 | 14.69 | 14.03 | 12.93 | 12.41 | 10.44 | 4.5 |
| `--ink-muted` | 9.66 | 9.14 | 8.72 | 8.04 | 7.72 | 6.49 | 4.5 |
| `--accent` (as text or icon) | 9.34 | 8.83 | 8.43 | 7.77 | 7.46 | 6.28 | 4.5 |
| `--signal` (non-text) | 7.21 | 6.82 | 6.51 | 6.00 | 5.76 | 4.84 | 3 |
| `--boundary` (non-text) | 4.92 | 4.65 | 4.44 | 4.09 | 3.93 | 3.30 | 3 |
| `--separator` | 2.22 | 2.10 | 2.01 | 1.85 | 1.77 | 1.49 | none |

`--on-accent` on `--accent`: 8.83. On `--accent-hover`: 10.76. Status text on its tint: OK 8.76, Info 8.02, Warning 8.42, Danger 7.83. Text on the destructive fill: 10.38.

**Surface steps are weak on purpose.** Panel against canvas is 1.21 (Paper) and 1.11 (Ink); hover and selected fills are 1.13 to 1.34 against the panel. A fill alone never carries meaning: panels are divided by a separator line, and selection always has a marker ([section 2](#2-principles), principle 3).

**`--ink-disabled`** is 2.6 to 4.3 on its surfaces. WCAG exempts disabled controls. Never use it for anything a person needs to read.

### 3.5 Color rules

- Use tokens only. No raw hex values in components, except the artboard table and status table above.
- `--accent` appears in five places: primary button, links, active rail icon, selected-row marker, active tab line. Do not add a sixth.
- `--signal` appears on the canvas (selection, arrival emphasis) and as the small dot for "new". It is never a button or text color. In the Ink theme it sits close in hue to the accent, so never place the two side by side.
- Muted text is allowed on every surface in the tables above. Do not introduce a new fill without measuring muted text on it.
- Themes are chosen in Settings: System, Paper, Ink. System follows `prefers-color-scheme`. The theme is set with `data-theme` on the `html` element before first paint, so there is no flash.

## 4. Type

Two families, both self-hosted as WOFF2 with `font-display: swap`. No requests to font services.

| Role | Family | Fallback |
| --- | --- | --- |
| Interface and reading | Inter (variable) | `system-ui, -apple-system, "Segoe UI", sans-serif` |
| Labels and machine text | IBM Plex Mono (400, 500) | `ui-monospace, "SF Mono", Menlo, Consolas, monospace` |

| Token | Size / line height | Weight | Family | Use |
| --- | --- | --- | --- | --- |
| `--type-plate` | 12 / 16 | 500 | Mono, uppercase, letter-spacing 0.06em | Section headings in panels, artboard labels, table column headings |
| `--type-code` | 12 / 16 | 400 | Mono | IDs, sizes, zoom, revision, timestamps in logs |
| `--type-caption` | 12 / 16 | 500 | Sans | Component labels on the canvas, pill text |
| `--type-body` | 14 / 20 | 400 | Sans | Rows, inspector values, menu items, buttons (500) |
| `--type-body-strong` | 14 / 20 | 600 | Sans | Selected row, emphasized values |
| `--type-large` | 16 / 24 | 400 | Sans | Dialog body, empty states, notes, legal pages |
| `--type-title` | 18 / 24 | 600 | Sans | Dialog titles, the project name in the sidebar |
| `--type-heading` | 24 / 32 | 600 | Sans, letter-spacing -0.01em | Page headings (projects, settings) |
| `--type-display` | 32 / 40 | 700 | Sans, letter-spacing -0.02em | Landing page headline, wordmark |

Rules:

- Nothing is smaller than 12 pixels. Twelve pixels is for short labels only. Anything read as a sentence is 14 or larger.
- Sizes are set in `rem` (16 pixel root) so that browser text-size settings apply.
- Inputs use 16 pixels on touch devices so that mobile browsers do not zoom on focus.
- Numbers in tables and the inspector use `font-variant-numeric: tabular-nums`.
- Long names truncate with an ellipsis on one line and show the full name in a tooltip on hover and on focus. Headings and empty-state text wrap with `text-wrap: balance`.
- Sentence case everywhere except label plates.

## 5. Space and size

**Spacing scale** (pixels): 2, 4, 8, 12, 16, 24, 32, 48, 64. Use these and nothing between.

| Token | Value | Use |
| --- | --- | --- |
| `--rail-width` | 56 | Rail |
| `--sidebar-width` | 304 (240 to 480) | Sidebar, resizable |
| `--inspector-width` | 320 | Inspector |
| `--row` | 32 | Tree rows, page rows, menu items |
| `--control` | 32 | Buttons, inputs, selects |
| `--control-large` | 40 | Landing page and dialog primary actions |
| `--touch` | 44 | Minimum size of anything tappable on touch devices |
| `--toolbar` | 40 | Canvas toolbar height |
| `--icon` | 16 | Icons in rows and buttons |
| `--icon-large` | 20 | Rail icons |
| `--indent` | 16 | Tree indent per level |

- Panel padding is 16 horizontally. Section headers are 40 tall. Sections are separated by a separator line, not by extra space.
- The gap between an icon and its label is 8. The gap between related controls is 8, between groups 16.
- On pointer devices the smallest target is 24 by 24 (the row menu button inside a 32 pixel row). On touch devices it is 44 by 44.

## 6. Shape, line, and depth

| Token | Value | Use |
| --- | --- | --- |
| `--radius-small` | 4px | Rows, pills with text, tooltips, canvas labels |
| `--radius` | 6px | Buttons, inputs, the canvas toolbar |
| `--radius-large` | 10px | Menus, dialogs, cards, drawers |
| `--radius-full` | 999px | Count badges, dots, switches |
| `--line` | 1px solid `--separator` | Structure |
| `--line-control` | 1px solid `--boundary` | Controls |
| `--shadow-overlay` | Paper: `0 8px 24px rgb(39 33 29 / 0.16)`. Ink: `0 8px 24px rgb(0 0 0 / 0.5)` | Menus, dialogs, toasts, the canvas toolbar. Always together with `--line-control`, never alone. |

- Items on the canvas (artboards, components) have square corners. They represent screens and documents.
- There is one shadow. Panels, cards, and rows are flat.
- No gradients, blur, or glow anywhere in the interface.

## 7. Motion

| Token | Value | Use |
| --- | --- | --- |
| `--fast` | 120ms | Hover, press, focus |
| `--medium` | 180ms | Panels and drawers opening, menus |
| `--slow` | 240ms | Viewport moves when navigating to an item |
| `--ease` | `cubic-bezier(0.2, 0, 0, 1)` | All of the above |

- With `prefers-reduced-motion: reduce`: viewport moves are instant, panels appear without sliding, skeletons do not shimmer, and the arrival emphasis is a steady outline.
- Nothing loops except the loading indicator.
- Live updates replace content without a transition.

## 8. Icons

- Lucide, 1.5 pixel stroke, drawn at 16 or 20, colored with `currentColor`. Bundled with the app.
- One icon per concept, everywhere:

| Concept | Icon |
| --- | --- |
| File (pages and layers) | `file` |
| Agents | `sparkle` |
| Settings | `settings` |
| Page | `file` |
| Artboard | `frame` |
| HTML component | `app-window` |
| Image component | `image` |
| Note component | `sticky-note` |
| Copy link | `link` |
| Copy prompt | `message-square-share` |
| Refresh | `refresh-cw` |
| Open in focus view | `maximize-2` |
| History | `history` |
| Lock | `lock` |
| Trash | `trash-2` |
| More actions | `ellipsis-vertical` |

- An icon without a visible label always has an accessible name and a tooltip. Decorative icons have `aria-hidden="true"`.
- No emoji.

## 9. Layout

### 9.1 Desktop shell (900 pixels and wider)

```text
┌──────┬─────────────────────┬──────────────────────────────────────┬──────────────┐
│ Rail │ Sidebar             │ Canvas                               │ Inspector    │
│ 56   │ 304                 │                 ┌──────────────────┐ │ 320          │
│      │ Project name     ⋮  │                 │ Canvas toolbar   │ │ (when        │
│ File │─────────────────────│                 └──────────────────┘ │  something   │
│ Agts │ PAGES          ⌕ +  │                                      │  is selected)│
│      │  Page 1             │   ┌ ARTBOARD NAME ─ ─ ─ ─ ─ ┐        │              │
│      │  Page 2             │   ╎  ┌──────┐  ┌──────┐     ╎        │              │
│      │─────────────────────│   ╎  │      │  │      │     ╎        │              │
│      │ ARTBOARDS           │   ╎  └──────┘  └──────┘     ╎        │              │
│      │ ▸ Artboard          │   └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘        │              │
│ Set. │ ▾ Artboard          │                                      │              │
│      │    Component        │                                      │              │
└──────┴─────────────────────┴──────────────────────────────────────┴──────────────┘
```

- The shell is `100dvh` tall with `overflow: hidden`. Only the page list, layers tree, inspector body, and activity list scroll.
- Rail on `--rail`. Sidebar and inspector on `--panel`. Canvas on `--canvas`. One separator line between each.
- The canvas toolbar floats at the top of the canvas, 12 from the top and right edges.
- Tab order: skip link, rail, sidebar, canvas toolbar, canvas, inspector.

### 9.2 Small screens (below 900 pixels)

- The rail becomes a bottom bar, 56 tall plus the safe-area inset, with File, Agents, and Settings as icon-and-label buttons.
- File and Agents open as a drawer from the left covering at most 88% of the width. The inspector opens as a sheet from the bottom covering at most 70% of the height. Both sit over `--scrim`, trap focus, and close on Escape, on the Close button, and on a tap outside.
- The canvas toolbar keeps Refresh, the live state, and zoom. The agent status moves into the Agents drawer.

### 9.3 Other pages

Projects, settings, and legal pages use a centered column, 720 wide at most, on `--panel`, with 24 padding (16 on small screens), a heading in `--type-heading`, and the rail still present when signed in.

## 10. Components

Each component lists its parts, sizes, and states. "Focus" always means the ring in [section 12.1](#121-focus) unless stated.

### 10.1 Rail

- 56 wide. Buttons are 40 by 48: a 20 pixel icon above a 12 pixel sans caption ("File", "Agents"). Settings is pinned to the bottom.
- Default: `--ink-muted` icon and caption. Hover: `--selected` fill, `--ink`. Active (its panel is open): `--selected` fill, `--accent` icon, `--ink` caption, and a 3 by 24 `--accent` bar at the left edge of the rail.
- Each is a `button` with `aria-pressed`.

### 10.2 Sidebar header

- 56 tall. Project name in `--type-title`, truncated. A `ellipsis-vertical` icon button on the right opens the project menu.
- A separator below.

### 10.3 Section header (label plate)

- 40 tall, 16 horizontal padding. The title in `--type-plate`, `--ink-muted`. Icon buttons (24 by 24) on the right.
- It is a heading element (`h2`) for screen readers.

### 10.4 Page row

- 32 tall, 16 left padding, `--radius-small`, inset 8 from the sidebar edges.
- Default: `--ink`, body. Hover: `--hover`. Current: `--selected` fill, a 3 pixel `--accent` bar on the left edge, `--type-body-strong`.
- A `ellipsis-vertical` button appears on hover and on focus within the row, and is always visible on touch devices.
- Renaming turns the name into an input of the same height. Enter saves, Escape cancels.

### 10.5 Layers tree

- Rows are 32 tall. Indent 16 per level. From the left: expand chevron (16, artboards only), type icon (16, `--ink-muted`), name (`--type-body`), then trailing items.
- Artboard rows show an 8 by 8 square swatch in the artboard color before the name. Component rows show the type icon.
- Trailing items, right-aligned: lock icon if locked, comment count pill if any, "New" or "Updated" dot in `--signal` (with a visually hidden text equivalent), and the `ellipsis-vertical` button on hover or focus.
- States are the same as the page row. The selected row is the item selected on the canvas.
- Empty state inside the section: "No artboards on this page yet." in `--ink-muted`.

### 10.6 Canvas

**Background.** `--canvas`. A dot grid (1 pixel dots in `--separator`, every 24 pixels at 100%) is shown between 50% and 400% zoom to make panning legible. It is decorative and hidden in forced-colors mode.

**Artboard.**

- Outline: 1.5 pixels, dashed (6 on, 4 off), in the artboard color. Line width and dash length stay constant on screen at every zoom.
- Label: 8 above the top-left corner, in `--type-plate` in the artboard color, followed by the component count in `--ink-muted`, for example `CHECKOUT, THREE DIRECTIONS  4`. The label is hidden when the artboard is narrower than 80 pixels on screen.
- Hover: the outline becomes solid.
- Selected: solid 2 pixel outline in the artboard color, plus four corner marks (L-shaped, 10 pixels long, 2 pixels thick) in `--signal` outside each corner. The change from dashed to solid and the corner marks mean selection does not depend on color.

**Component.**

- Edge: a 1 pixel `--separator` outline, so that a white mockup on Paper and a dark mockup on Ink both have a visible edge.
- Label: 6 above the top-left corner, `--type-caption` in `--ink-muted`, truncated to the component's width, hidden when the component is narrower than 60 pixels on screen.
- Hover: 1 pixel `--boundary` outline.
- Selected: 2 pixel solid `--signal` outline, offset 2 pixels outside the component so that it is always seen against the canvas and not against the mockup, plus the same four corner marks.
- Keyboard focus without selection: the focus ring, offset 4.
- Placeholder (too small or beyond the live budget): a flat fill in the component's `background` color with the same edge. No text inside.
- Loading: a `--hover` fill with a slow shimmer. Failed: a `--raised` fill with a centered warning icon, "Could not load", and a Retry button, shown only when the block is at least 160 by 80 on screen; otherwise the icon alone.
- Note components: `--raised` background, 16 padding, `--type-large` text, a 3 pixel `--boundary` top edge.

**Arrival emphasis** (when a link opens an item). The selection outline thickens from 2 to 4 pixels and back, twice, over 1.2 seconds. With reduced motion: a steady 4 pixel outline for 2 seconds, then the normal selection.

**Change markers** (P1). A pill in Info colors with the text "New" or "Updated" to the right of the item's label.

### 10.7 Canvas toolbar

- One bar, 40 tall, on `--raised` with `--line-control`, `--radius`, and `--shadow-overlay`. Groups are divided by a vertical separator.
- Left group: Refresh (icon button). Live state: an 8 pixel dot and text, "Live" with the time of the last change in Info or OK colors, or "Paused" in `--ink-muted`.
- Middle group, only when an agent is active: a status pill in Info colors, for example "Codex · Drafting cart variants · 20s". It is a button that opens the Agents panel. `needs_input` uses Warning colors, `done` uses OK.
- Right group: zoom out, the percentage in `--type-code` (min width 56, opens the zoom menu), zoom in, then the inspector toggle.

### 10.8 Inspector

- Header: 56 tall. Type icon, name in `--type-title` (truncated), Close button.
- Body: sections with label-plate headings. Properties are rows of label (`--ink-muted`, 96 wide) and value (`--ink`). Machine values use `--type-code`.
- Link field: a read-only input showing the link, with a Copy button attached on the right. Selecting the field selects all of its text.
- Actions: a column of secondary buttons with icons. Delete is last, separated by 16, as a ghost button in Danger text.

### 10.9 Buttons

All: 32 tall, 12 horizontal padding, `--radius`, `--type-body` at weight 500, 8 gap to an icon. Large: 40 tall, 16 padding.

| Kind | Default | Hover | Pressed | Disabled |
| --- | --- | --- | --- | --- |
| Primary | `--accent` fill, `--on-accent` text | `--accent-hover` | Same as hover, moved down 1 pixel | `--hover` fill, `--ink-disabled` text |
| Secondary | `--raised` fill, `--line-control`, `--ink` text | `--hover` fill | `--selected` fill | `--separator` border, `--ink-disabled` text |
| Ghost | No fill or border, `--ink` text | `--hover` fill | `--selected` fill | `--ink-disabled` text |
| Destructive | Danger solid fill ([section 3.2](#32-status-tokens)) | 8% darker (Paper) or lighter (Ink) | Same as hover | As primary |
| Icon button | 32 by 32 (24 by 24 inside rows), ghost styling | | | |

- One primary button per view at most.
- A button that is working shows a 16 pixel spinner in place of its icon, keeps its width, sets `aria-busy="true"`, and ignores further presses.
- Disabled buttons use the `disabled` attribute. Where the reason is not obvious, do not disable: let the press explain what is missing.

### 10.10 Inputs

- 32 tall (44 on touch), `--raised` fill, `--line-control`, `--radius`, 8 horizontal padding, `--type-body` (16 pixels on touch). Placeholder in `--ink-muted`.
- Every input has a visible label above it (`--type-body`, weight 500), linked with `for`. Help text below in `--ink-muted`. Error text below in Danger text with an icon, linked with `aria-describedby`, and the input gets `aria-invalid="true"` and a Danger border 2 pixels thick.
- Search inputs have a `search` icon on the left and a Clear button when filled.
- Segmented control (for example scope: Read, Read and write): a `--line-control` box with equal segments; the chosen segment has `--selected` fill and weight 600. It is a radio group.
- Switch: 32 by 20 track with `--line-control`. Off: `--raised` track, `--boundary` thumb. On: `--accent` track, `--on-accent` thumb, and a check mark inside the thumb so that state does not depend on color. `role="switch"`.

### 10.11 Menus

- `--raised`, `--line-control`, `--radius-large`, `--shadow-overlay`, 4 padding, minimum width 200.
- Items: 32 tall, `--radius-small`, 8 padding, optional icon on the left, optional shortcut on the right in `--type-code` and `--ink-muted`. Highlighted: `--hover`. Destructive items use Danger text and sit last, after a separator.

### 10.12 Dialogs

- Centered, 480 wide (640 for the connect dialog), `--raised`, `--line-control`, `--radius-large`, `--shadow-overlay`, 24 padding, over `--scrim`.
- Title in `--type-title`. Body in `--type-large`. Actions right-aligned at the bottom: secondary on the left, primary on the right.
- Destructive confirmations name the thing and the consequence ("Delete the page Checkout and its 3 artboards? You can restore it from trash for 30 days.") and use the destructive button. Permanent deletion requires typing the item's name.
- On small screens dialogs are full-width sheets from the bottom.

### 10.13 Tooltips and toasts

- Tooltip: `--ink` fill with `--panel` text, `--type-caption`, `--radius-small`, 4 by 8 padding. Appears after 500 milliseconds of hover and immediately on keyboard focus. Stays while hovered. Closes on Escape.
- Toast: bottom center, `--raised`, `--line-control`, `--radius`, `--shadow-overlay`, 12 by 16 padding, an icon and one line of text, optional action button. Confirmations ("Link copied") leave after 4 seconds. Toasts with an action or an error stay until dismissed. At most one visible at a time.

### 10.14 Pills, badges, and dots

- Status pill: 20 tall, `--radius-small`, 6 horizontal padding, `--type-caption`, status text color on its tint. Always contains text.
- Count badge: 18 tall, `--radius-full`, minimum width 18, `--selected` fill with `--ink` text.
- Dot: 8 pixels, `--radius-full`. Always paired with text, visible or visually hidden.

### 10.15 Agents panel

- **Status rows:** connection name (`--type-body-strong`), a status pill (Working, Done, Needs input, Idle), the message, and a relative time in `--type-code`.
- **Activity rows:** 16 pixel actor icon (`sparkle` for agents, `user` for people), a sentence ("Codex added component Login, variant B") where the item name is a link, the agent's note beneath in `--ink-muted` if present, and the time on the right in `--type-code`. Day headings are label plates.
- **Connect button:** primary, at the top of the panel when the user has no connections; secondary otherwise.

### 10.16 Connect dialog

- Tabs across the top, one per connection path.
- Steps are a numbered list (this is a real sequence).
- The MCP URL, the token, and the setup snippet are each shown in a code block: `--panel` fill, `--line`, `--radius`, `--type-code` at 14 pixels, with a Copy button at the top right. The token block is followed by a Warning banner: "This token is shown once. Store it somewhere safe and do not paste it into a chat."

### 10.17 Focus view

- Full window on `--canvas`. Header 56 tall on `--panel` with a separator: Back button, name, size and revision in `--type-code`, previous and next buttons, Copy link, Copy prompt, Download, Close.
- The component is centered with 32 padding around it, with the same 1 pixel edge as on the canvas.

### 10.18 Empty, loading, and error states

- **Empty states** are left-aligned within a centered column 360 wide: a label plate ("NO PROJECTS YET"), one sentence in `--type-large`, then the next action. No illustrations.
- **First run** shows three numbered steps (a real sequence): connect an agent, ask it for a mockup (with a copyable example prompt in a code block), come back and refresh.
- **Loading:** skeleton rows in `--hover` matching the final layout. A spinner only inside buttons.
- **Errors:** a Danger banner at the top of the affected panel: icon, what happened, what to do, and a Retry button if it helps.
- **No access and not found:** centered column, `--type-heading` title, one sentence, the signed-in email, and links to the project list and to sign out.

### 10.19 Landing page

- `--panel` background, a centered column 720 wide.
- Wordmark at the top left. "Sign in with ChatGPT" (primary, large) at the top right and again under the headline.
- Headline in `--type-display`: "A design board your agent draws on." One sentence beneath in `--type-large`, `--ink-muted`.
- One image: a screenshot of a real board in the current theme, with a 1 pixel `--boundary` edge, and alt text describing it.
- Three short points as a plain list (they are not a sequence, so no numbers): it draws, you view; every item has a link; nothing in a mockup can run.
- Footer: Privacy, Terms, contact.

### 10.20 Wordmark

- "Flatbed" in Inter 700, letter-spacing -0.02em, `--ink`.
- Mark: a square outline in `--ink` with one small filled square in `--accent` at its top-right corner (the plotter head on the bed). Usable at 16, 24, and 32 pixels. The same mark is the favicon, with a Paper and an Ink variant chosen by `prefers-color-scheme`.

## 11. Words

- **Voice:** plain, short, specific. Say what happened and what to do next. No exclamation marks, no "please", no "oops", no "simply".
- **Buttons are verbs:** "Copy link", "Create token", "Restore". Never "OK" or "Submit".
- **Sentence case** for everything except label plates.
- **Errors:** "Could not load the page. Check your connection and refresh." Not "Something went wrong."
- **Times:** relative up to 7 days ("20s", "5 min ago", "yesterday"), then a date. The full date and time are in a `title` and available to screen readers.
- **Numbers** carry units: "1440 by 900", "3 components", "revision 4".

| Use | Not |
| --- | --- |
| Project | File, board, workspace |
| Page | Canvas, tab |
| Artboard | Section, group, frame |
| Component | Frame, layer, element, card |
| Agent | Bot, AI, assistant |
| Connection | Integration, session |
| Token | Key, secret, password |
| Revision | Version |
| Trash | Bin, archive |
| Refresh | Reload, sync |

The sidebar section that lists artboards and components is titled "Artboards".

## 12. Accessibility rules

Target: WCAG 2.2 level AA in both themes. Behavior (keyboard model, announcements, the canvas equivalent) is specified in `prd.md` section 18. These are the visual rules.

### 12.1 Focus

- Every focusable element shows `outline: 2px solid var(--focus); outline-offset: 2px` on `:focus-visible`. Inside tightly packed lists (tree rows, menu items) the offset is `-2px` so that the ring is not clipped.
- The ring uses `outline`, not `box-shadow`, so that it survives forced-colors mode.
- `--focus` against every surface is at least 10.4:1 in both themes. Against the accent fill, the 2 pixel gap of surface color separates ring and button.
- Focus is never hidden behind the canvas toolbar, a drawer, or a toast: scroll the focused item into the unobscured area.

### 12.2 Contrast

- Text: 4.5:1. Large text (24 pixels, or 18.66 pixels bold): 3:1.
- Boundaries of inputs and buttons, icons that carry meaning, the focus ring, and selection indicators: 3:1 against what is next to them.
- Muted text goes only on the six surfaces in [section 3.4](#34-measured-contrast).
- With `prefers-contrast: more`: `--separator` takes the value of `--boundary`, `--ink-muted` takes the value of `--ink`, and artboard outlines become 2 pixels.
- With `forced-colors: active`: keep all borders and outlines, remove fills that carry state and rely on borders, set `forced-color-adjust: none` only on mockup frames and artboard color swatches.

### 12.3 State without color

| State | Second cue |
| --- | --- |
| Selected row | 3 pixel accent bar, heavier weight, `aria-selected` or `aria-current` |
| Selected canvas item | Line style change, corner marks, announcement |
| Active rail button | Accent bar, `aria-pressed` |
| Switch on | Check mark in the thumb |
| Status | Text in the pill |
| New or updated | Text ("New"), visible or visually hidden |
| Error on a field | Icon, message text, thicker border |
| Artboard color | The artboard's name |

### 12.4 Size and reflow

- Targets: 24 by 24 minimum with a pointer, 44 by 44 on touch.
- The interface works at 200% text size without clipping and reflows at 320 CSS pixels wide.
- Text is never placed in an image.

### 12.5 Motion and time

- Honor `prefers-reduced-motion` as in [section 7](#7-motion).
- Nothing flashes more than three times a second.
- Toasts that contain an action do not time out.

## 13. Tokens as CSS

```css
:root,
[data-theme="paper"] {
  color-scheme: light;

  --canvas: #e6dfd5;
  --rail: #ede5db;
  --panel: #f8f4ee;
  --raised: #fffdf9;
  --hover: #ece4d9;
  --selected: #e2d8cb;
  --separator: #bfb6ab;
  --boundary: #77706a;

  --ink: #27211d;
  --ink-muted: #5e544d;
  --ink-disabled: #8f857d;

  --accent: #694b37;
  --accent-hover: #573d2c;
  --on-accent: #ffffff;
  --signal: #c24400;
  --focus: #27211d;
  --scrim: rgb(39 33 29 / 0.45);

  --ok-text: #24553e;      --ok-tint: #e2eee6;
  --info-text: #314d60;    --info-tint: #e3e9ee;
  --warning-text: #6f4500; --warning-tint: #f6e7c8;
  --danger-text: #9b2c1f;  --danger-tint: #f7e1dc;
  --danger-solid: #9b2c1f; --on-danger: #ffffff;

  --artboard-magenta: #a8105e;
  --artboard-blue: #1d55b8;
  --artboard-green: #1f6b3a;
  --artboard-amber: #8a5200;
  --artboard-violet: #6a3cb0;
  --artboard-teal: #0d6470;
  --artboard-red: #b02a1e;
  --artboard-slate: #4a5560;

  --shadow-overlay: 0 8px 24px rgb(39 33 29 / 0.16);
}

[data-theme="ink"] {
  color-scheme: dark;

  --canvas: #141210;
  --rail: #1b1816;
  --panel: #211c19;
  --raised: #28231f;
  --hover: #2c2622;
  --selected: #3a322c;
  --separator: #544c45;
  --boundary: #8c8178;

  --ink: #f1e9df;
  --ink-muted: #c6b8ad;
  --ink-disabled: #81776f;

  --accent: #d8b08a;
  --accent-hover: #e6c4a3;
  --on-accent: #1b1816;
  --signal: #ff7a3d;
  --focus: #f1e9df;
  --scrim: rgb(0 0 0 / 0.6);

  --ok-text: #b6e9ca;      --ok-tint: #253c31;
  --info-text: #b9d6ea;    --info-tint: #263843;
  --warning-text: #f2d08a; --warning-tint: #3f3219;
  --danger-text: #f5b8ad;  --danger-tint: #4a2520;
  --danger-solid: #f5b8ad; --on-danger: #1b1816;

  --artboard-magenta: #ff6fae;
  --artboard-blue: #7aa8ff;
  --artboard-green: #6fd08c;
  --artboard-amber: #f0b24a;
  --artboard-violet: #b99cff;
  --artboard-teal: #5fd0d6;
  --artboard-red: #ff8370;
  --artboard-slate: #aab4bf;

  --shadow-overlay: 0 8px 24px rgb(0 0 0 / 0.5);
}

:root {
  --font-sans: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  --font-mono: "IBM Plex Mono", ui-monospace, "SF Mono", Menlo, Consolas, monospace;

  --space-1: 2px;  --space-2: 4px;  --space-3: 8px;  --space-4: 12px;
  --space-5: 16px; --space-6: 24px; --space-7: 32px; --space-8: 48px; --space-9: 64px;

  --rail-width: 56px;
  --sidebar-width: 304px;
  --inspector-width: 320px;
  --row: 32px;
  --control: 32px;
  --control-large: 40px;
  --touch: 44px;
  --toolbar: 40px;

  --radius-small: 4px;
  --radius: 6px;
  --radius-large: 10px;
  --radius-full: 999px;

  --fast: 120ms;
  --medium: 180ms;
  --slow: 240ms;
  --ease: cubic-bezier(0.2, 0, 0, 1);
}

@media (prefers-contrast: more) {
  :root {
    --separator: var(--boundary);
    --ink-muted: var(--ink);
  }
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --fast: 0ms;
    --medium: 0ms;
    --slow: 0ms;
  }
}

:focus-visible {
  outline: 2px solid var(--focus);
  outline-offset: 2px;
}
```

When the theme setting is System, a small inline script in the document head sets `data-theme` to `paper` or `ink` from `prefers-color-scheme` before first paint, and updates it when the preference changes.

## 14. Acceptance checklist

- [ ] Both themes use only the tokens in section 13.
- [ ] Every pair in section 3.4 measures as listed in the built product.
- [ ] Accent appears only in its five places. Signal appears only on the canvas and as the "new" dot.
- [ ] Every selected, active, on, and error state has its second cue from section 12.3.
- [ ] Every focusable element shows the focus ring, and none is clipped or hidden.
- [ ] No text is smaller than 12 pixels, and no sentence is smaller than 14.
- [ ] One radius scale, one separator, one boundary, one shadow.
- [ ] Artboard outlines and labels keep a constant size on screen from 5% to 400% zoom.
- [ ] A white mockup on Paper and a black mockup on Ink both have a visible edge.
- [ ] Reduced motion, increased contrast, and forced colors each produce a usable interface.
- [ ] At 320 pixels wide and at 200% text size, nothing is clipped or overlapping.
- [ ] Fonts and icons load from the site's own origin.
- [ ] Every label uses the words in section 11.
