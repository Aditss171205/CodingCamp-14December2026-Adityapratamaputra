# Implementation Plan: Todo List Life Dashboard

## Overview

This plan turns the approved requirements and design into implementation work on the three-file codebase (`index.html`, `css/style.css`, `js/app.js`). Because the repository was found to contain no application source, task 0.1 first scaffolds the full vanilla app from the design document. The plan then closes the one functional gap (clock seconds), layers the token-driven Visual Design System over the structure for a polished, layout-consistent interface, and finishes with the manual verification checklist. Property-based testing is intentionally not part of this plan: the behavior is DOM rendering and storage side effects under a no-test-setup mandate, so verification is the browser checklist defined in the design document.

## Tasks

### 0. Application scaffold

- [x] 0.1 Create `index.html` and `js/app.js` implementing the vanilla single-page Dashboard exactly as the design document specifies: static markup for the header region (clock, date, greeting, name button/dialog, theme toggle), timer card (duration input, MM:SS display, start/stop/reset), todo card (add form, sort select, task rows with checkbox, inline-edit label, edit/delete affordances, counters), and links card (add form, link chips with remove buttons, empty state); plus the `js/app.js` IIFE modules `Store`/`KEYS` (defensive get/set with typed fallbacks), `Clock` (immediate render then one-second interval, time formatted zero-padded HH:MM:SS via `second: "2-digit"`), `Name` (dialog with `window.prompt` fallback), `Theme` (saved choice, else `prefers-color-scheme`, toggle persists), `Timer` (timestamp-based countdown, persisted minutes clamped 1-120, completion beep in try/catch), `Todos` (add/edit/done/delete/sort/persist with case-insensitive duplicate rejection and inline auto-clearing feedback), and `Links` (URL normalization to HTTPS, `new URL` validation, URL-duplicate rejection, chip removal, persistence), storing under the namespaced keys `tld.todos`, `tld.links`, `tld.name`, `tld.theme`, `tld.minutes`, `tld.sort`, with a boot sequence invoking each module once. No build step, no test setup, exactly one JS file in `js/`. _Requirements: 1.1-1.6, 2.1-2.6, 3.1-3.10, 4.1-4.7, 5.1-5.3, 6.1-6.3, 7.1-7.3, 8.1-8.2_

### 1. Clock seconds rendering

- [x] 1.1 Update the Clock module's render call in `js/app.js` so the header time formats as zero-padded HH:MM:SS (include `second: "2-digit"` alongside two-digit hour and minute) while keeping the existing one-second update interval. _Requirements: 1.1_

### 2. Design tokens and consistent layout

- [x] 2.1 Refactor the token blocks in `css/style.css` (`:root` and `html[data-theme="dark"]`) into the full role set defined by the Visual Design System: color roles for both themes, a fixed spacing ladder, control and card radii, card and floating shadows, and the display/heading/body/caption typography steps. _Requirements: 8.3, 8.5_
- [x] 2.2 Rewrite component rules to consume only tokens: shared base styling for buttons, inputs, selects, and link chips (uniform height, border, focus ring, font), and identical padding, gap, border, radius, shadow, and heading rules across the timer, to-do, and links cards plus the name dialog, in both the two-column grid and its single-column reflow. _Requirements: 8.5, 8.4_
- [x] 2.3 Implement the polish layer in `css/style.css` using tokens only: accent header treatment for the clock/greeting hero, hover states with short (120-200 ms) color/shadow transitions on buttons, chips, and the theme toggle, accent focus rings for keyboard users, accent-and-glow styling for the running timer display, strike-through and muted styling for done tasks, and styled feedback and empty-state components; no load-path animations. _Requirements: 8.6, 8.1, 8.2_

### 3. Verification

- [x] 3.1 Verify the single-column layout below the breakpoint reflows with the same spacing tokens and remains fully usable, with no horizontal overflow. _Requirements: 8.4_
- [x] 3.2 Execute the design document's manual verification checklist items 1 through 11 in Chrome, Firefox, and one WebKit-family browser: clock seconds ticking, greeting and name persistence, timer start/stop/reset/duration and completion, task add/edit/done/delete with duplicate rejection and all sort modes persisted, quick-link normalization/duplicate rejection/removal/persistence and empty state, theme switching and OS-preference fallback, storage resilience in a private window, and the token-discipline and polish review across both themes. _Requirements: 1.1-1.6, 2.1-2.6, 3.1-3.10, 4.1-4.7, 5.1-5.3, 6.1-6.3, 7.1-7.4, 8.1-8.6_
- [x]* 3.3 Package the page as a browser extension new-tab page (manifest pointing at `index.html`) and smoke-test that it loads and persists data. _Requirements: 7.4_

## Notes

- Checkpoint after task 2.3: visually review both themes against the Visual Design System before starting verification tasks.
- Task 0.1 was added after execution discovered the repository contained no application source; it scaffolds the full vanilla app from design.md so the original edit/verify tasks have real files to act on.
- Task 3.3 is optional; it satisfies the browser-extension compatibility expectation without blocking the core deliverable.
- Keep exactly one CSS file in `css/` and one JavaScript file in `js/`; all new styling must live in the existing stylesheet.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["0.1", "1.1", "2.1"] },
    { "id": 1, "tasks": ["2.2", "2.3"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["3.2", "3.3"] }
  ]
}
```
