# CodingCamp-14December2026-Adityapratamaputra
First project

## Loading the Dashboard as a browser extension new-tab page

The repository root doubles as an unpacked extension: `manifest.json` is a Manifest V3
file whose `chrome_url_overrides.newtab` entry points at `index.html`, so the whole page
(`index.html`, `css/style.css`, `js/app.js`) is packaged without any extra build step.
Opening `index.html` directly as a plain web page keeps working unchanged; browsers only
read `manifest.json` when the folder is loaded as an extension.

### Chrome / Edge (Chromium)

1. Open `chrome://extensions` (or `edge://extensions` in Edge).
2. Turn on **Developer mode** (toggle in the top corner).
3. Click **Load unpacked** and select this repository folder (the one containing
   `manifest.json`).
4. Open a new tab. The Dashboard loads from `chrome-extension://<id>/index.html` in
   place of the browser's default new-tab page. (Chrome asks once whether to keep the
   change; confirm it.)

### Firefox

Firefox also reads the same `manifest.json`: it supports Manifest V3 with the
`chrome_url_overrides.newtab` override, and the included
`browser_specific_settings.gecko` block gives the extension an installable id.

1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...**
3. Pick `manifest.json` in this folder.
4. Open a new tab and confirm the Dashboard replaces the default page.

Temporary add-ons are removed when Firefox closes; a permanent install would require
signing on addons.mozilla.org, which is outside this project's scope.

### Smoke test: load + persistence

1. On the new-tab page, add a task (for example "smoke test").
2. Open another new tab (or press Ctrl/Cmd+R) so the Dashboard reloads from the
   extension origin.
3. Confirm the task is still listed with the correct pending/total counters, and that
   name, theme, timer duration, sort order, and quick links survive as well.

The app stores everything under the `tld.*` keys in the extension page's `localStorage`.
Chromium and Firefox both grant extension pages (including new-tab overrides) a normal,
partitioned `localStorage`, so the persistence behavior matches the standalone web page.
If a specific engine or profile restricts extension-page storage, that surfaces as data
not surviving the reload above; treat it as an environment finding for the human
unpacked-load check rather than a code defect, and report it instead of working around
it with the extension storage API.
