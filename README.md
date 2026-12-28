<div align="center">
  <img src="./assets/banner.svg" alt="FocusSprintDeck banner" width="100%" />
  <img src="./assets/logo.svg" alt="FocusSprintDeck logo" width="76" height="76" />
  <h1>FocusSprintDeck</h1>
  <p><strong>Distraction-free browser focus timer with zero external assets and instant keyboard control.</strong></p>
  <p>
    <a href="CHANGELOG.md"><img src="https://img.shields.io/badge/version-1.2.0-0284c7?style=for-the-badge" alt="Version 1.2.0" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22c55e?style=for-the-badge" alt="MIT License" /></a>
    <a href="#project-structure"><img src="https://img.shields.io/badge/HTML5-single%20file-E34F26?style=for-the-badge" alt="Single HTML5 file" /></a>
    <a href="#highlights"><img src="https://img.shields.io/badge/dependencies-0-brightgreen?style=for-the-badge" alt="Zero dependencies" /></a>
    <a href="#quick-start"><img src="https://img.shields.io/badge/offline-ready-0ea5e9?style=for-the-badge" alt="Offline ready" /></a>
    <a href="#development--testing"><img src="https://img.shields.io/badge/tests-node%20--test-38bdf8?style=for-the-badge" alt="Node test runner" /></a>
    <a href="#contributing"><img src="https://img.shields.io/badge/PRs-welcome-8b5cf6?style=for-the-badge" alt="PRs welcome" /></a>
  </p>
  <img src="./assets/preview.svg" alt="FocusSprintDeck interface preview" width="780" />
  <p>
    <a href="#quick-start">Quick Start</a> ·
    <a href="#highlights">Highlights</a> ·
    <a href="#keyboard-shortcuts">Shortcuts</a> ·
    <a href="#project-structure">Structure</a> ·
    <a href="#development--testing">Testing</a> ·
    <a href="CHANGELOG.md">Changelog</a> ·
    <a href="LICENSE">License</a>
  </p>
</div>

> If FocusSprintDeck helps you stay in flow, consider starring the repository — it helps others find a calm, private way to focus.

FocusSprintDeck is a Pomodoro and deep-work sprint timer that lives in **one HTML file**. No accounts, no trackers, no CDN requests, no build step — open it, press <kbd>Space</kbd>, and get to work. It is designed for long stretches of uninterrupted concentration: the interface stays quiet, the clock stays legible, and everything you need is one keystroke away.

## Highlights

- **Pomodoro presets** — Focus (25 min), Break (5 min), and Long Break (15 min), switchable with one click or one key.
- **Instant keyboard control** — <kbd>Space</kbd> starts/pauses, <kbd>R</kbd> resets, and <kbd>1</kbd>/<kbd>2</kbd>/<kbd>3</kbd> pick a mode without touching the mouse. Modified shortcuts (<kbd>Ctrl</kbd>/<kbd>Alt</kbd>/<kbd>Cmd</kbd>) are left untouched.
- **Always-on awareness** — the browser tab title mirrors the remaining time while running, and a smooth progress bar shows how much of the sprint is left.
- **Local session stats** — completed sprints are counted and persisted in `localStorage` under `fsd_done`; nothing leaves your device.
- **Accessible by default** — `role="timer"` with `aria-live="polite"`, `aria-pressed` on stateful buttons, a labelled mode group, visible `:focus-visible` rings, and `prefers-reduced-motion` support.
- **Zero external assets** — inline CSS, inline JS, inline SVG favicon, and a system font stack; works offline and from `file://`.
- **Resilient storage** — gracefully degrades in private-browsing contexts where `localStorage` throws.
- **No interval leaks** — switching modes, resetting, or pausing always clears the active `setInterval` handle first.

## Quick Start

No installation, bundler, or package manager is required.

```bash
# Option 1: open directly in your browser (works from file://)
open index.html            # macOS
xdg-open index.html        # Linux
start index.html           # Windows

# Option 2: serve locally (optional)
python3 -m http.server 8080
# then visit http://localhost:8080
```

To run the unit test suite (Node.js 18+):

```bash
npm test
# equivalent to: node --test test/*.test.mjs
```

## Keyboard Shortcuts

![FocusSprintDeck keyboard shortcuts reference](./assets/shortcuts.svg)

| Key | Action |
| --- | --- |
| <kbd>Space</kbd> | Start / Pause the current sprint |
| <kbd>R</kbd> | Reset the current mode to its full duration |
| <kbd>1</kbd> | Focus mode (25 min) |
| <kbd>2</kbd> | Break mode (5 min) |
| <kbd>3</kbd> | Long Break mode (15 min) |

Shortcuts are ignored when <kbd>Ctrl</kbd>, <kbd>Alt</kbd>, or <kbd>Cmd</kbd> is held, so browser and OS bindings continue to work normally.

## Project Structure

```text
focus-sprint-deck/
├── index.html            # Entire application: markup, CSS, state machine (no imports)
├── assets/
│   ├── banner.svg        # Vector showcase banner used in README
│   ├── logo.svg          # Vector mark used in docs
│   ├── preview.svg       # Vector UI preview used in docs
│   └── shortcuts.svg     # Vector keyboard reference used in docs
├── test/
│   └── app.test.mjs      # Unit tests for the shipped inline script and docs contract
├── CHANGELOG.md          # Release notes
├── LICENSE               # MIT
├── package.json          # Test script & metadata (zero dependencies)
└── README.md             # You are here
```

The UI is a single `<main class="panel">` with three logical regions:

1. **Mode deck** — buttons carrying `data-mins` that select the duration.
2. **Clock & progress** — `#clock` (`MM:SS`), `#progress-fill`, plus a dynamic `document.title`.
3. **Controls & stats** — `#toggle`, `#reset`, `#done`, and a keyboard hint legend.

State is intentionally minimal: `duration`, `remaining`, `timer` (the `setInterval` handle), and `done`. A single `draw()` function renders the clock, progress bar, toggle state, and tab title; `stop()` clears the interval before any mode change, reset, or pause. When the countdown reaches `00:00`, the timer stops, increments the persisted sprint count exactly once, and reloads the full duration on the next start.

```text
click / keyboard ──▶ setMode / startOrPause / reset
                           │
                           ▼
                      stop() clears timer
                           │
                           ▼
                   draw() renders UI + title
                           │
               1s tick ────┴─── remaining === 0 ──▶ done++ → localStorage
```

## Development & Testing

Because there is no build step, the test harness reads `index.html`, extracts its inline `<script>`, and runs it in a `vm` sandbox with a minimal DOM, fake `setInterval`, and in-memory `localStorage`. Tests therefore exercise the exact code shipped to browsers rather than a duplicate copy, and also check the documentation and vector-asset contract.

Covered behaviors:

- Initial render (`25:00`, 100% progress, 0 completed sprints) and persisted stats hydration.
- Start, tick, pause, resume, and reset without leaking intervals.
- Sprint completion, one-time count increment, and `localStorage` persistence.
- Mode switching via button clicks and `1`/`2`/`3` keys, including `aria-pressed` and active state.
- <kbd>Space</kbd> / <kbd>R</kbd> keyboard shortcuts, tab-title updates, and storage-failure tolerance.
- Modified key events (<kbd>Ctrl</kbd>/<kbd>Alt</kbd>/<kbd>Cmd</kbd>) are ignored so browser shortcuts stay intact.
- Single-file, zero-external-request contract, accessibility attributes, and valid README/LICENSE/CHANGELOG/SVG assets.

```bash
npm test
```

## Privacy & Offline Use

FocusSprintDeck makes **no network requests** when running. It stores only a single integer — your completed sprint count — in your browser's `localStorage`. There are no cookies, analytics, telemetry, remote fonts, or external scripts, so the app works identically with Wi-Fi turned off.

## Contributing

Issues and pull requests are welcome. Please keep the app single-file and dependency-free, run `npm test` before submitting, and update `CHANGELOG.md` for user-visible changes.

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for release history and upgrade notes.

## License

[MIT](LICENSE) © 2026 saimenref
