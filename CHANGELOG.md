# Changelog

All notable changes to FocusSprintDeck are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.0] - 2026-12-28

### Added
- Showcase-style `README.md` with a centered logo/title/badge hero, `./assets/` preview image, star callout, Highlights, Quick Start, Project Structure, and Development & Testing sections.
- Unit tests asserting the showcase README structure, centered links, local-only asset references, and consistent version metadata.

### Changed
- Aligned `package.json` version (`1.2.0`), README version badge, and changelog release metadata.
- Updated the keyboard-shortcuts reference in the README to a local `./assets/shortcuts.svg` image.

### Fixed
- Corrected the sprint counter shown in `assets/banner.svg` from `12` to `0` to match the initial application state.

## [1.1.0] - 2026-12-25

### Added
- Showcase-style `README.md` with shields.io badges, table of contents, keyboard legend, layout/architecture overview, testing guide, and privacy notes.
- Vector showcase banner (`assets/banner.svg`) and keyboard shortcuts reference (`assets/shortcuts.svg`) for the README.
- Automated checks in `test/app.test.mjs` covering documentation, MIT license, changelog, and SVG asset integrity alongside the app logic.

### Changed
- Added explicit `:focus-visible` outlines and a `prefers-reduced-motion` rule in `index.html` for keyboard and motion accessibility.
- Refined `assets/preview.svg` to match the initial timer state shown on first load.
- Replaced self-referential badge links in the README with links to the relevant repository sections and documents.

### Fixed
- Global keyboard shortcuts now ignore events with <kbd>Ctrl</kbd>, <kbd>Alt</kbd>, or <kbd>Cmd</kbd> modifiers so browser bindings such as reload remain usable.

## [1.0.0] - 2026-12-14

### Added
- Single-file browser application (`index.html`) with a dark, distraction-free sprint panel.
- Three sprint presets: Focus (25 min), Break (5 min), and Long Break (15 min).
- Start/Pause and Reset controls with live countdown, progress indicator, and tab title time display.
- Keyboard shortcuts: `Space` to start/pause, `R` to reset, `1`/`2`/`3` to switch modes.
- Local completed-sprint counter backed by `localStorage` (`fsd_done`).
- Vector logo and UI preview (`assets/logo.svg`, `assets/preview.svg`).
- Showcase `README.md`, MIT `LICENSE`, and this changelog.
- Zero-dependency unit test suite (`node --test`) that executes the shipped inline script against a DOM/timer harness.

### Changed
- Added accessible labels, `aria-live` timer announcements, `aria-pressed` state, and keyboard hint legend.
- Hardened `localStorage` access for private-browsing environments and guarded against duplicate intervals.

[Unreleased]: https://github.com/saimenref/focus-sprint-deck/compare/v1.2.0...HEAD
[1.2.0]: https://github.com/saimenref/focus-sprint-deck/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/saimenref/focus-sprint-deck/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/saimenref/focus-sprint-deck/releases/tag/v1.0.0
