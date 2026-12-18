/* ==========================================================================
   Todo List Life Dashboard — behavior layer (single JS file)
   Self-contained IIFE modules, each owning its DOM, state, rendering, and
   persistence through the shared Store helper. No framework, no build step.
   ========================================================================== */

/* --------------------------------------------------------------------------
   Store + KEYS — defensive Local Storage access
   -------------------------------------------------------------------------- */
const KEYS = Object.freeze({
  todos: "tld.todos",
  links: "tld.links",
  name: "tld.name",
  theme: "tld.theme",
  minutes: "tld.minutes",
  sort: "tld.sort",
});

const Store = (function () {
  function get(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) {
        return fallback;
      }
      const parsed = JSON.parse(raw);
      if (Array.isArray(fallback)) {
        // List-typed reads coerce anything that is not an array to [].
        return Array.isArray(parsed) ? parsed : fallback;
      }
      if (typeof fallback === "number") {
        return typeof parsed === "number" && isFinite(parsed) ? parsed : fallback;
      }
      if (typeof fallback === "string") {
        return typeof parsed === "string" ? parsed : fallback;
      }
      // Unknown/optional fallback (e.g. null): pass valid primitives through.
      if (parsed === null || typeof parsed === "object") {
        return fallback;
      }
      return parsed;
    } catch (err) {
      return fallback;
    }
  }

  function set(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      // Storage may be unavailable (private mode, quota); ignore failures.
    }
  }

  return { get: get, set: set };
})();

function $(id) {
  return document.getElementById(id);
}

/* --------------------------------------------------------------------------
   Clock — live time, locale date, time-of-day greeting
   -------------------------------------------------------------------------- */
const Clock = (function () {
  const timeEl = $("clock-time");
  const dateEl = $("clock-date");
  const greetingEl = $("greeting-text");
  const nameEl = $("greeting-name");

  // Time format is fixed by Requirement 1.1 (zero-padded ASCII HH:MM:SS),
  // so the formatter pins a Latin-digit 24-hour locale instead of inheriting
  // the browser default, which may use non-Latin digits or 12-hour patterns.
  // The date formatter below stays locale-aware for Requirement 1.2.
  const timeFmt = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const dateFmt = new Intl.DateTimeFormat(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  function greetingFor(hour) {
    if (hour < 5) {
      return "Good night";
    }
    if (hour < 12) {
      return "Good morning";
    }
    if (hour < 18) {
      return "Good afternoon";
    }
    return "Good evening";
  }

  function render() {
    const now = new Date();
    timeEl.textContent = timeFmt.format(now);
    dateEl.textContent = dateFmt.format(now);
    greetingEl.textContent = greetingFor(now.getHours());
    nameEl.textContent = Name.saved();
  }

  function start() {
    render();
    window.setInterval(render, 1000);
  }

  return { start: start, render: render };
})();

/* --------------------------------------------------------------------------
   Name — greeting personalization with dialog + prompt fallback
   -------------------------------------------------------------------------- */
const Name = (function () {
  const buttonEl = $("name-button");
  const dialogEl = $("name-dialog");
  const formEl = $("name-form");
  const inputEl = $("name-input");
  const cancelEl = $("name-cancel");

  const DEFAULT_NAME = "friend";

  function normalize(raw) {
    const trimmed = String(raw || "").trim().slice(0, 30);
    return trimmed;
  }

  function saved() {
    return normalize(Store.get(KEYS.name, DEFAULT_NAME)) || DEFAULT_NAME;
  }

  function persist(raw) {
    const value = normalize(raw);
    Store.set(KEYS.name, value);
  }

  function apply() {
    buttonEl.addEventListener("click", function () {
      if (dialogEl && typeof dialogEl.showModal === "function") {
        inputEl.value = saved();
        dialogEl.showModal();
        inputEl.focus();
        inputEl.select();
      } else {
        const answer = window.prompt("What should the greeting call you?", saved());
        if (answer !== null) {
          persist(answer);
          Clock.render();
        }
      }
    });

    if (dialogEl && typeof dialogEl.showModal === "function") {
      formEl.addEventListener("submit", function () {
        persist(inputEl.value);
        dialogEl.close();
        Clock.render();
      });
      cancelEl.addEventListener("click", function () {
        dialogEl.close();
      });
    }
  }

  return { apply: apply, saved: saved };
})();

/* --------------------------------------------------------------------------
   Theme — saved choice, prefers-color-scheme fallback, persisted toggle
   -------------------------------------------------------------------------- */
const Theme = (function () {
  const toggleEl = $("theme-toggle");

  function resolved() {
    const saved = Store.get(KEYS.theme, null);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
    try {
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      return prefersDark ? "dark" : "light";
    } catch (err) {
      return "light";
    }
  }

  function paint(mode) {
    document.documentElement.setAttribute("data-theme", mode);
    toggleEl.textContent = mode === "dark" ? "Light mode" : "Dark mode";
  }

  function apply() {
    paint(resolved());
    toggleEl.addEventListener("click", function () {
      const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      Store.set(KEYS.theme, next);
      paint(next);
    });
  }

  return { apply: apply };
})();

/* --------------------------------------------------------------------------
   Timer — timestamp-based focus countdown
   -------------------------------------------------------------------------- */
const Timer = (function () {
  const displayEl = $("timer-display");
  const minutesEl = $("timer-minutes");
  const startEl = $("timer-start");
  const stopEl = $("timer-stop");
  const resetEl = $("timer-reset");

  const MIN_MINUTES = 1;
  const MAX_MINUTES = 120;
  const DEFAULT_MINUTES = 25;

  let minutes = DEFAULT_MINUTES;
  let remainingMs = 0;
  let endAt = null;
  let running = false;
  let tick = null;

  function clampMinutes(value) {
    if (typeof value !== "number" || !isFinite(value)) {
      return DEFAULT_MINUTES;
    }
    return Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, Math.round(value)));
  }

  function remainingNow() {
    if (!running) {
      return remainingMs;
    }
    return Math.max(0, endAt - Date.now());
  }

  function render() {
    const ms = remainingNow();
    const totalSeconds = Math.floor(ms / 1000);
    const mm = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const ss = String(totalSeconds % 60).padStart(2, "0");
    displayEl.textContent = mm + ":" + ss;
    displayEl.classList.toggle("is-running", running);
    displayEl.classList.toggle("is-done", !running && remainingMs === 0);
  }

  function clearTick() {
    if (tick !== null) {
      window.clearInterval(tick);
      tick = null;
    }
  }

  function beep() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) {
        return;
      }
      const ctx = new Ctx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.5);
      window.setTimeout(function () {
        try {
          ctx.close();
        } catch (err) {
          /* closing is best-effort */
        }
      }, 700);
    } catch (err) {
      // Audio may be blocked; the timer still stops at zero.
    }
  }

  function complete() {
    running = false;
    remainingMs = 0;
    endAt = null;
    clearTick();
    render();
    beep();
  }

  function start() {
    if (running) {
      return;
    }
    if (remainingMs <= 0) {
      remainingMs = minutes * 60000;
    }
    endAt = Date.now() + remainingMs;
    running = true;
    render();
    clearTick();
    tick = window.setInterval(function () {
      if (!running) {
        clearTick();
        return;
      }
      if (Date.now() >= endAt) {
        complete();
        return;
      }
      render();
    }, 250);
  }

  function stop() {
    if (!running) {
      return;
    }
    remainingMs = remainingNow();
    running = false;
    endAt = null;
    clearTick();
    render();
  }

  function reset() {
    running = false;
    endAt = null;
    clearTick();
    remainingMs = minutes * 60000;
    render();
  }

  function applyDuration() {
    if (running) {
      // Duration changes apply only while stopped (Requirement 2.5).
      minutesEl.value = String(minutes);
      return;
    }
    const requested = clampMinutes(Number(minutesEl.value));
    minutes = requested;
    Store.set(KEYS.minutes, minutes);
    minutesEl.value = String(minutes);
    remainingMs = minutes * 60000;
    render();
  }

  function init() {
    minutes = clampMinutes(Store.get(KEYS.minutes, DEFAULT_MINUTES));
    minutesEl.value = String(minutes);
    remainingMs = minutes * 60000;
    startEl.addEventListener("click", start);
    stopEl.addEventListener("click", stop);
    resetEl.addEventListener("click", reset);
    minutesEl.addEventListener("change", applyDuration);
    render();
  }

  return { init: init };
})();

/* --------------------------------------------------------------------------
   Todos — add/edit/done/delete/sort/persist with duplicate guards
   -------------------------------------------------------------------------- */
const Todos = (function () {
  const formEl = $("todo-form");
  const inputEl = $("todo-input");
  const listEl = $("todo-list");
  const emptyEl = $("todo-empty");
  const feedbackEl = $("todo-feedback");
  const countersEl = $("todo-counters");
  const sortEl = $("todo-sort");

  const SORTS = ["created", "created-asc", "alpha", "status"];

  let tasks = [];
  let sortMode = "created";
  let feedbackTimer = null;
  let editingId = null;

  function normalizeTask(raw) {
    if (!raw || typeof raw !== "object") {
      return null;
    }
    if (typeof raw.text !== "string" || raw.text.trim() === "") {
      return null;
    }
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : Math.random().toString(36).slice(2, 10),
      text: raw.text,
      done: Boolean(raw.done),
      created: typeof raw.created === "number" && isFinite(raw.created) ? raw.created : Date.now(),
    };
  }

  function sameText(a, b) {
    return a.trim().toLowerCase() === b.trim().toLowerCase();
  }

  function duplicateOf(text, excludeId) {
    return tasks.some(function (t) {
      return t.id !== excludeId && sameText(t.text, text);
    });
  }

  function feedback(message) {
    feedbackEl.textContent = message;
    feedbackEl.classList.add("is-visible");
    if (feedbackTimer !== null) {
      window.clearTimeout(feedbackTimer);
    }
    feedbackTimer = window.setTimeout(function () {
      feedbackEl.textContent = "";
      feedbackEl.classList.remove("is-visible");
      feedbackTimer = null;
    }, 3000);
  }

  function persist() {
    Store.set(KEYS.todos, tasks);
  }

  function sorted() {
    const copy = tasks.slice();
    if (sortMode === "created-asc") {
      copy.sort(function (a, b) {
        return a.created - b.created;
      });
    } else if (sortMode === "alpha") {
      copy.sort(function (a, b) {
        return a.text.localeCompare(b.text);
      });
    } else if (sortMode === "status") {
      copy.sort(function (a, b) {
        if (a.done !== b.done) {
          return a.done ? 1 : -1;
        }
        return b.created - a.created;
      });
    } else {
      copy.sort(function (a, b) {
        return b.created - a.created;
      });
    }
    return copy;
  }

  function stopEditing() {
    editingId = null;
  }

  function beginEdit(row, task) {
    if (editingId === task.id) {
      return;
    }
    editingId = task.id;
    const label = row.querySelector(".task-label");
    const editor = document.createElement("input");
    editor.className = "input task-edit-input";
    editor.type = "text";
    editor.value = task.text;
    editor.setAttribute("aria-label", "Edit task text");
    label.replaceWith(editor);
    editor.focus();
    editor.select();

    function finish(nextText, cancelled) {
      if (editingId !== task.id) {
        return;
      }
      stopEditing();
      const trimmed = String(nextText || "").trim();
      if (cancelled || trimmed === "") {
        if (!cancelled) {
          feedback("Task text cannot be empty.");
        }
        render();
        return;
      }
      if (duplicateOf(trimmed, task.id)) {
        feedback("That task already exists.");
        render();
        return;
      }
      task.text = trimmed;
      persist();
      render();
    }

    editor.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") {
        ev.preventDefault();
        finish(editor.value, false);
      } else if (ev.key === "Escape") {
        ev.preventDefault();
        finish(editor.value, true);
      }
    });
    editor.addEventListener("blur", function () {
      finish(editor.value, false);
    });
  }

  function renderRow(task) {
    const row = document.createElement("li");
    row.className = "task" + (task.done ? " task-done" : "");
    row.dataset.id = task.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", "Mark task done");
    checkbox.addEventListener("change", function () {
      task.done = checkbox.checked;
      persist();
      render();
    });
    row.appendChild(checkbox);

    const label = document.createElement("span");
    label.className = "task-label";
    label.textContent = task.text;
    row.appendChild(label);

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "button button-ghost task-edit";
    editBtn.textContent = "Edit";
    editBtn.setAttribute("aria-label", "Edit task");
    editBtn.addEventListener("click", function () {
      beginEdit(row, task);
    });
    row.appendChild(editBtn);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "button button-ghost task-delete";
    deleteBtn.textContent = "Delete";
    deleteBtn.setAttribute("aria-label", "Delete task");
    deleteBtn.addEventListener("click", function () {
      tasks = tasks.filter(function (t) {
        return t.id !== task.id;
      });
      stopEditing();
      persist();
      render();
    });
    row.appendChild(deleteBtn);

    return row;
  }

  function render() {
    listEl.textContent = "";
    const ordered = sorted();
    ordered.forEach(function (task) {
      listEl.appendChild(renderRow(task));
    });
    emptyEl.hidden = tasks.length !== 0;
    const pending = tasks.filter(function (t) {
      return !t.done;
    }).length;
    countersEl.textContent =
      pending + " pending \u00B7 " + tasks.length + " total";
  }

  function addTask(ev) {
    ev.preventDefault();
    const text = inputEl.value.trim();
    if (text === "") {
      feedback("Enter some task text first.");
      inputEl.focus();
      return;
    }
    if (duplicateOf(text, null)) {
      feedback("That task already exists.");
      inputEl.focus();
      return;
    }
    tasks.push({
      id: Math.random().toString(36).slice(2, 10),
      text: text,
      done: false,
      created: Date.now(),
    });
    persist();
    render();
    inputEl.value = "";
    inputEl.focus();
  }

  function init() {
    tasks = Store.get(KEYS.todos, [])
      .map(normalizeTask)
      .filter(function (t) {
        return t !== null;
      });
    const savedSort = Store.get(KEYS.sort, "created");
    sortMode = SORTS.indexOf(savedSort) !== -1 ? savedSort : "created";
    sortEl.value = sortMode;

    formEl.addEventListener("submit", addTask);
    sortEl.addEventListener("change", function () {
      sortMode = sortEl.value;
      Store.set(KEYS.sort, sortMode);
      render();
    });
    render();
  }

  return { init: init };
})();

/* --------------------------------------------------------------------------
   Links — quick-link chips with URL normalization and validation
   -------------------------------------------------------------------------- */
const Links = (function () {
  const formEl = $("link-form");
  const nameEl = $("link-name");
  const urlEl = $("link-url");
  const listEl = $("link-list");
  const emptyEl = $("link-empty");
  const feedbackEl = $("link-feedback");

  let links = [];
  let feedbackTimer = null;

  function normalizeLink(raw) {
    if (!raw || typeof raw !== "object") {
      return null;
    }
    if (typeof raw.name !== "string" || raw.name.trim() === "") {
      return null;
    }
    if (typeof raw.url !== "string" || raw.url === "") {
      return null;
    }
    return {
      id: typeof raw.id === "string" && raw.id ? raw.id : Math.random().toString(36).slice(2, 10),
      name: raw.name,
      url: raw.url,
    };
  }

  function feedback(message) {
    feedbackEl.textContent = message;
    feedbackEl.classList.add("is-visible");
    if (feedbackTimer !== null) {
      window.clearTimeout(feedbackTimer);
    }
    feedbackTimer = window.setTimeout(function () {
      feedbackEl.textContent = "";
      feedbackEl.classList.remove("is-visible");
      feedbackTimer = null;
    }, 3000);
  }

  function persist() {
    Store.set(KEYS.links, links);
  }

  function renderChip(link) {
    const chip = document.createElement("li");
    chip.className = "link-chip";
    chip.dataset.id = link.id;

    const anchor = document.createElement("a");
    anchor.className = "chip-link";
    anchor.href = link.url;
    anchor.target = "_blank";
    anchor.rel = "noopener noreferrer";
    anchor.textContent = link.name;
    chip.appendChild(anchor);

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "button button-ghost chip-remove";
    removeBtn.textContent = "Remove";
    removeBtn.setAttribute("aria-label", "Remove link " + link.name);
    removeBtn.addEventListener("click", function () {
      links = links.filter(function (l) {
        return l.id !== link.id;
      });
      persist();
      render();
    });
    chip.appendChild(removeBtn);

    return chip;
  }

  function render() {
    listEl.textContent = "";
    links.forEach(function (link) {
      listEl.appendChild(renderChip(link));
    });
    emptyEl.hidden = links.length !== 0;
  }

  function normalizeUrl(raw) {
    const value = String(raw || "").trim();
    if (value === "") {
      return null;
    }
    const hasHttpScheme = /^https?:\/\//i.test(value);
    if (!hasHttpScheme) {
      // An explicit scheme is anything shaped like "name:" whose remainder is
      // not a plain port ("example.com:8080" is a host with a port and must
      // keep the https-prefix path). Any other scheme — ftp://, mailto:,
      // javascript:, file:// — is rejected outright (Requirement 4.3) instead
      // of being blindly prefixed, which previously produced parseable but
      // bogus saved URLs such as "https://ftp//example.com".
      const scheme = /^([a-z][a-z0-9+.-]*):(.*)$/i.exec(value);
      if (scheme && !/^\d/.test(scheme[2])) {
        return null;
      }
    }
    const withScheme = hasHttpScheme ? value : "https://" + value;
    let parsed;
    try {
      parsed = new URL(withScheme);
    } catch (err) {
      return null;
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.hostname === "") {
      return null;
    }
    return parsed.href;
  }

  function addLink(ev) {
    ev.preventDefault();
    const name = nameEl.value.trim();
    const url = normalizeUrl(urlEl.value);
    if (name === "") {
      feedback("Enter a name for the link.");
      nameEl.focus();
      return;
    }
    if (url === null) {
      feedback("That does not look like a valid http(s) URL.");
      urlEl.focus();
      return;
    }
    if (links.some(function (l) {
      return l.url === url;
    })) {
      feedback("That link is already saved.");
      urlEl.focus();
      return;
    }
    links.push({
      id: Math.random().toString(36).slice(2, 10),
      name: name,
      url: url,
    });
    persist();
    render();
    nameEl.value = "";
    urlEl.value = "";
    nameEl.focus();
  }

  function init() {
    links = Store.get(KEYS.links, [])
      .map(normalizeLink)
      .filter(function (l) {
        return l !== null;
      });
    formEl.addEventListener("submit", addLink);
    render();
  }

  return { init: init };
})();

/* --------------------------------------------------------------------------
   Boot sequence — invoke each module exactly once
   -------------------------------------------------------------------------- */
function boot() {
  Theme.apply();
  Name.apply();
  Timer.init();
  Todos.init();
  Links.init();
  Clock.start();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}
