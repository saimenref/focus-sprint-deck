# FocusSprintDeck

<p align="center">
  <img src="assets/logo.svg" alt="FocusSprintDeck logo" width="96" height="96" />
</p>

<h3 align="center">Distraction-free browser focus timer with zero external assets and instant keyboard control.</h3>

<p align="center">
  <img src="https://img.shields.io/badge/version-1.0.0-0284c7?style=flat-square" alt="Version 1.0.0" />
  <img src="https://img.shields.io/badge/license-MIT-22c55e?style=flat-square" alt="MIT License" />
  <img src="https://img.shields.io/badge/HTML5-single%20file-E34F26?style=flat-square" alt="HTML5 single file" />
  <img src="https://img.shields.io/badge/dependencies-0-brightgreen?style=flat-square" alt="Zero dependencies" />
  <img src="https://img.shields.io/badge/tests-node%20--test-38bdf8?style=flat-square" alt="Node test runner" />
  <img src="https://img.shields.io/badge/PRs-welcome-8b5cf6?style=flat-square" alt="PRs welcome" />
</p>

---

## Preview

![FocusSprintDeck interface preview](assets/preview.svg)

One HTML file, one calm panel, no accounts, no trackers, no CDN requests. Open it and start a sprint.

## Quick Start

No install, build step, or package manager required — the app is a single self-contained file.

```bash
# Option 1: open directly in your browser
open index.html            # macOS
xdg-open index.html        # Linux
start index.html           # Windows

# Option 2: serve locally (optional)
python3 -m http.server 8080
# then visit http://localhost:8080
```

Run the test suite (Node.js 18+):

```bash
node --test test/*.test.mjs
# or
npm test
```

## Features

- **Pomodoro presets** — Focus (25 min), Break (5 min), and Long Break (15 min) with one click or a single number key.
- **Instant keyboard control** — `Space` starts/pauses, `R` resets, `1`/`2`/`3` switch modes without touching the mouse.
- **Always-on awareness** — the browser tab title mirrors the remaining time and the panel shows a smooth progress bar.
- **Local session stats** — completed sprints persist in `localStorage` under `fsd_done`; nothing leaves your device.
- **Accessible by default** — `role="timer"` with `aria-live`, `aria-pressed` state on toggles, visible focus states, and readable contrast.
- **Zero external assets** — inline CSS, inline JS, inline SVG favicon, system font stack; works offline and from `file://`.
- **Resilient storage** — gracefully degrades when `localStorage` is disabled in private browsing.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Start / Pause the current sprint |
| `R` | Reset the current mode to full duration |
| `1` | Focus mode (25 min) |
| `2` | Break mode (5 min) |
| `3` | Long Break mode (15 min) |

## Layout & Architecture

```text
focus-sprint-deck/
├── index.html            # Entire application: markup, CSS, state machine (no imports)
├── assets/
│   ├── logo.svg          # Vector mark used in docs
│   └── preview.svg       # Vector UI preview used in docs
├── test/
│   └── app.test.mjs      # Unit tests for the shipped inline script
├── CHANGELOG.md          # Release notes
├── LICENSE               # MIT
├── package.json          # Test script & metadata (no dependencies)
└── README.md             # You are here
```

The UI is a single `<main class="panel">` with three logical regions:

1. **Mode deck** — buttons carrying `data-mins` that select the duration.
2. **Clock & progress** — `#clock` (`MM:SS`), `#progress-fill`, plus a dynamic `document.title`.
3. **Controls & stats** — `#toggle`, `#reset`, `#done`, and a keyboard legend.

State is intentionally minimal: `duration`, `remaining`, `timer` (the `setInterval` handle), and `done`. A single `draw()` function renders the clock, progress bar, and tab title; `stop()` clears the interval and resets button state before any mode change or reset. On reaching `00:00`, the timer stops, increments the persisted sprint count exactly once, and auto-reloads the remaining time on the next start.

## Testing

Because there is no build step, the test harness loads `index.html`, extracts its inline `<script>`, and runs it in a `vm` sandbox with a minimal DOM, fake `setInterval`, and in-memory `localStorage`. Tests therefore exercise the exact code shipped to browsers rather than a duplicate copy.

Covered behaviors:

- Initial render (`25:00`, 100% progress, 0 completed sprints) and persisted stats hydration.
- Start, tick, pause, resume, and reset without leaking intervals.
- Sprint completion, one-time count increment, and `localStorage` persistence.
- Mode switching via button clicks and `1`/`2`/`3` keys, including `aria-pressed` and active state.
- `Space` / `R` keyboard shortcuts, tab-title updates, and storage-failure tolerance.

```bash
npm test
```

## Contributing

Issues and pull requests are welcome. Please keep the app single-file and dependency-free, run `npm test` before submitting, and update `CHANGELOG.md` for user-visible changes.

## License

[MIT](LICENSE) © 2026 saimenref
