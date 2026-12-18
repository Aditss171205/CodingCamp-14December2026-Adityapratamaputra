# Design Document

## Overview

The Todo List Life Dashboard is a single-page, client-only web application composed of three static files: `index.html` for structure, `css/style.css` for styling, and `js/app.js` for behavior. It renders five interactive regions — clock and greeting, focus timer, task list, quick links, and theme control — over a single persistence layer backed by the browser Local Storage API. There is no backend, no build step, and no framework.

## Key Decisions

1. **Vanilla stack with one CSS and one JS file.** Satisfies Requirement 7 (technology and structure constraints) and keeps load time minimal: the browser fetches exactly one stylesheet and one script.
2. **Module pattern per feature.** `js/app.js` is organized as self-contained immediately-invoked modules (`Store`, `Clock`, `Name`, `Theme`, `Timer`, `Todos`, `Links`) that each own their DOM elements, state, rendering, and persistence. This keeps the single file readable and avoids global state coupling beyond a small shared `Store` helper and `KEYS` map.
3. **Defensive storage wrapper.** All reads and writes go through `Store.get`/`Store.set`, which validate parsed shapes and swallow storage failures so private-browsing modes degrade to in-memory operation (Requirement 6.2).
4. **Timestamp-based countdown.** The timer computes remaining time from a recorded end timestamp rather than decrementing a counter, so throttled background tabs do not drift. Persistence stores only the configured duration, not running state, keeping reload semantics simple.
5. **Case-insensitive duplicate detection for tasks, URL-based duplicate detection for links.** Task text is trimmed and lowercased before comparison; link URLs are normalized to absolute HTTPS form and compared as full URLs, which implements Requirements 3.2/3.4 and 4.4.
6. **Full-list re-render after each mutation.** Task and link lists are small (tens of items), so re-rendering the whole list per mutation is simple, deterministic, and well within the responsiveness budget of Requirement 8.2.
7. **Theme via CSS custom properties.** Colors live in CSS variables under `html[data-theme]`; switching themes flips one attribute, and persistence stores the explicit choice, falling back to `prefers-color-scheme` (Requirement 5).
8. **Inline editing over a modal.** Task edits swap the label for a text input in place; Enter confirms, Escape cancels, and failed validation restores the original row, satisfying Requirements 3.3 and 3.4 without extra dialogs.
9. **Token-driven visual system with a consistent layout grid.** All color, spacing, radius, shadow, and typography values are defined once as CSS custom properties, and every card, control, input, and state consumes those tokens. The page uses one measurement language — uniform card padding, equal card gaps, a shared heading style, and one control height — so every component looks like part of a single product in both themes. Polished details (an accented header treatment, hover and transition feedback, styled focus rings, designed empty and feedback states) are token-driven as well, keeping the refined visual layer cheap to render and consistent everywhere (Requirements 8.3, 8.5–8.6).

## Architecture

```mermaid
flowchart TD
  subgraph Presentation ["index.html + css/style.css"]
    H["Header region: clock, date, greeting, name button, theme toggle"]
    T["Timer card: duration input, display, start/stop/reset"]
    D["Todo card: form, sort select, task rows, counters"]
    L["Links card: form, link chips"]
  end
  subgraph Behavior ["js/app.js"]
    CLK["Clock module"]
    NM["Name module"]
    TH["Theme module"]
    TM["Timer module"]
    TD["Todos module"]
    LK["Links module"]
    ST["Store helper (get/set) + KEYS map"]
  end
  LS[("Browser Local Storage")]

  H --> CLK
  H --> NM
  H --> TH
  T --> TM
  D --> TD
  L --> LK
  CLK -.reads only.-> CLK
  NM --> ST
  TH --> ST
  TM --> ST
  TD --> ST
  LK --> ST
  ST <--> LS
```

Each behavioral module subscribes only to the controls inside its own card, calls `Store` for persistence, and exposes a single `init`/`apply` entry point invoked once at page load by the boot sequence at the bottom of `app.js`.

## Components and Interfaces

- **`Store.get(key, fallback)`** — returns parsed JSON for `key`, or `fallback` when the key is absent, unparseable, or storage throws. Callers pass typed fallbacks (`[]`, `25`, `"friend"`, `null`).
- **`Store.set(key, value)`** — JSON-serializes and writes; failures are ignored so the session continues (Requirement 6.2).
- **`KEYS`** — the single source of truth for storage key names (see Data Models).
- **`Clock.start()`** — immediately renders time, date, and greeting, then re-renders every second so the display shows HH:MM:SS with live seconds (Requirement 1.1).
- **`Name.apply()`** — paints the saved name or the default `"friend"`; a header button opens the name dialog, and confirmation saves through `Store`.
- **`Theme.apply()`** — resolves saved choice, else OS preference; the toggle button flips and persists the mode.
- **`Timer.init()`** — restores the persisted minute count (default 25), clamps the input to 1–120, and wires Start/Stop/Reset. Public behavior: countdown display `MM:SS`, resume after Stop, full restore after Reset, completion beep wrapped in a try/catch.
- **`Todos.init()`** — restores tasks and the persisted sort mode, renders rows with checkbox, inline-edit label, edit and delete affordances, and wires the add form plus the sort select.
- **`Links.init()`** — restores quick links, renders chips with a `target="_blank" rel="noopener noreferrer"` anchor and a remove button, and wires the add form with URL normalization and duplicate rejection.

Signatures kept deliberately imperative and DOM-local; no shared event bus is needed because modules do not interact with one another.

## Visual Design System

The presentation layer follows a token-first system so the polished look stays consistent across every component and both themes.

**Design tokens (`:root` + `html[data-theme="dark"]` overrides).**

- Color roles: background, card background, text, muted text, border, accent, accent text, danger, success, and input background. Both themes define the identical role set so no component needs theme-specific rules.
- Spacing scale: a small fixed ladder (for example 4 / 8 / 12 / 16 / 24 px) used for paddings, gaps, and margins; no ad-hoc pixel values in component rules.
- Radii: two tokens only — a control radius (8 px) and a card radius (12 px) — so chips, inputs, buttons, and cards share corner language.
- Shadows: one soft card shadow token plus one stronger token for floating surfaces (the name dialog); both themes define both.
- Typography scale: named steps for display (clock), heading (card titles), body, and caption (counters, feedback), each with a fixed size and weight, set on a single system font stack.

**Layout consistency rules.**

- One app-width container (max-width token) with page padding from the spacing scale.
- Cards share identical padding, border treatment, radius, and shadow; card headings share the same style rule; the grid gap uses one spacing token, including the reflowed single-column layout.
- All interactive controls (buttons, inputs, selects, chips) draw from shared base rules so heights, borders, focus rings, and font sizes match wherever they appear.
- Alignment anchors are shared: form rows, toolbar rows, and card footers align on the same grid columns within their card.

**Polish layer (token-driven, performance-safe).**

- Header treatment: an accent gradient or colored display treatment behind the clock and greeting to give the page a hero focal point.
- Feedback affordances: hover states and short (120–200 ms) transitions on buttons, chips, and theme toggle; a distinct accent focus ring on inputs and controls for keyboard users.
- State design: running timer uses the accent color with a subtle glow; done tasks strike through with muted color; feedback and empty states are styled components rather than bare text.
- Motion is limited to color, shadow, and transform transitions triggered by `:hover`/`:focus`; no animations run on load paths or timers, preserving load-time and interaction budgets.

**Theme parity requirement.** Every token must be defined for light and dark; a component may not hard-code a color, radius, or shadow outside the token set, which keeps the two themes structurally identical and makes visual-consistency review mechanical.

## Data Models

All values are stored JSON-serialized under namespaced keys:

| Key | Shape | Notes |
| --- | --- | --- |
| `tld.todos` | `Array<Task>` | Task = `{ id: string, text: string, done: boolean, created: number }`; `id` is a random base-36 string; `created` is `Date.now()` in milliseconds for sorting. |
| `tld.links` | `Array<QuickLink>` | QuickLink = `{ id: string, name: string, url: string }`; `url` is an absolute HTTP(S) URL after normalization. |
| `tld.name` | `string` | Trimmed, max 30 characters; absent means default `"friend"`. |
| `tld.theme` | `"light" \| "dark"` | Absent falls back to `prefers-color-scheme`. |
| `tld.minutes` | `number` | Focus Timer duration in minutes, clamped to 1–120, default 25. |
| `tld.sort` | `"created" \| "created-asc" \| "alpha" \| "status"` | Task sort mode, default `"created"` (newest first). |

Sort semantics: `created` orders by descending creation timestamp; `created-asc` ascending; `alpha` by `localeCompare` of task text; `status` pending-first, then newest within each group.

Task duplicate rule: two tasks collide when their trimmed, lowercased texts are equal. Link duplicate rule: two links collide when their normalized URLs are equal.

## Error Handling

- **Storage unavailable or corrupted** — `Store` catches all exceptions and returns the fallback; list-typed reads additionally coerce non-array values to `[]`, so a corrupt payload can never break rendering (Requirements 6.1–6.2).
- **Empty or invalid task input** — addition is rejected with an inline, auto-clearing status message; the input keeps focus for retry (Requirement 3.2's non-destructive rejection).
- **Invalid task edit** — empty result or a colliding result cancels the edit, restores the previous row text, and reports the reason inline (Requirements 3.3–3.4).
- **Invalid quick-link input** — URLs are normalized (missing scheme becomes `https://`), then validated with `new URL`, rejecting anything outside `http:`/`https:`; duplicates and empty labels are rejected with inline feedback (Requirements 4.2–4.4).
- **Timer completion** — the countdown stops at zero and signals completion with a short Web Audio beep inside a try/catch so browsers that block audio still get a stopped, resettable timer (Requirement 2.6).
- **Dialog fallback** — browsers without `<dialog>` support fall back to `window.prompt` for the name change, preserving Requirement 7.4 behavior.

## Testing Strategy

The specification mandates no test setup (Requirement 7.3, NFR-1), so verification is a manual inspection checklist executed directly in a browser against the static files, repeated in at least Chrome and Firefox plus one WebKit/Safari-family browser for Requirement 7.4:

1. Clock shows zero-padded HH:MM:SS and advances its seconds digit each second; date and greeting match the current time of day (Requirements 1.1–1.3).
2. Changing the name updates the greeting immediately and survives reload; clearing storage restores the default name (Requirements 1.4–1.6).
3. Timer starts at 25:00, counts down visibly, pauses on Stop and resumes, restores the full duration on Reset, honors a changed duration when stopped, and persists the chosen minutes across reload; reaching zero stops the countdown with a completion signal (Requirements 2.1–2.6).
4. Add a task, toggle it done (visual strike-through), edit its text in place, and delete it; each change is present after reload (Requirements 3.1, 3.3, 3.5–3.8).
5. Attempt to add a task whose text differs only in case or whitespace from an existing one; confirm rejection with feedback and an unchanged list, and confirm the same guard on edit (Requirements 3.2, 3.4).
6. Cycle each sort mode, confirm ordering behavior, confirm the pending/total counter, and confirm the chosen mode persists after reload (Requirements 3.9–3.10).
7. Add links by full URL, by bare domain, and with an invalid scheme; confirm normalization, rejection, duplicate rejection, removal, persistence after reload, and the empty-state message (Requirements 4.1–4.7).
8. Toggle both themes, confirm immediate restyling and persistence; clear stored preference and confirm the OS color scheme is followed (Requirements 5.1–5.3).
9. Verify one CSS file and one JS file exist under `css/` and `js/`, and that the page works from a plain file open with private-mode storage restrictions (Requirements 6.1–6.3, 7.1–7.4).
10. Resize below the single-column breakpoint and confirm the layout remains usable; confirm list edits apply without page reloads (Requirements 8.2–8.4).
11. Review styling in both themes and confirm token discipline and polish: all cards share padding, radius, border, and shadow tokens; controls and inputs share height and focus styling; the header shows the accent treatment; hover, transition, and state styling (running timer, done tasks, feedback, empty states) render identically well in light and dark modes, with no hard-coded colors or ad-hoc spacing values in component rules (Requirements 8.3, 8.5–8.6). Property-based testing is intentionally omitted: the acceptance criteria cover DOM rendering, storage side effects, and user interactions, with no parsers or pure computational transforms to exercise with generated inputs, and the spec mandates no test setup (Requirement 7.3, NFR-1).

Because the behavior is DOM-rendering and side-effect driven with no parsers or serializable round trips beyond trivial JSON delegation to the storage API, property-based testing does not fit this project and is intentionally omitted; the manual checklist above is the verification mechanism.

## Traceability

- Requirement 1 (clock and greeting) — Components `Clock`, `Name`; Testing items 1–2; implementation file `js/app.js` clock/name modules.
- Requirement 2 (focus timer) — Component `Timer`; Testing item 3.
- Requirement 3 (task management) — Component `Todos`; Testing items 4–6.
- Requirement 4 (quick links) — Component `Links`; Testing item 7.
- Requirement 5 (theme) — Component `Theme`; Testing item 8.
- Requirement 6 (persistence and resilience) — Components `Store`/`KEYS` and every module's persist path; Testing items 2–9.
- Requirement 7 (technology and structure) — Key Decisions 1 and file layout; Testing item 9.
- Requirement 8 (performance, visual design, and consistency) — Key Decisions 6–9 and the Visual Design System section; Testing items 1, 10–11.

A known implementation gap carried into the task plan: the current clock renders HH:MM only, so the seconds field required by Requirement 1.1 must be added to the render call and its update cadence kept at one second.
