import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const html = readFileSync(join(root, 'index.html'), 'utf8');

function extractInlineScript(source) {
  const match = source.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, 'index.html must contain an inline <script>');
  return match[1];
}

function createElement(id, dataset = {}) {
  const el = {
    id,
    dataset,
    textContent: '',
    style: {},
    attributes: {},
    classList: {
      classes: new Set(),
      add(name) { this.classes.add(name); },
      remove(name) { this.classes.delete(name); },
      contains(name) { return this.classes.has(name); },
    },
    setAttribute(name, value) { this.attributes[name] = String(value); },
    getAttribute(name) { return this.attributes[name]; },
  };
  return el;
}

function initialText(id) {
  const match = html.match(new RegExp(`<[^>]*\\bid="${id}"[^>]*>([^<]*)<\\/`, 'i'));
  return match ? match[1] : '';
}

function createHarness({ storedDone = null, storageThrows = false } = {}) {
  const clock = createElement('clock');
  clock.textContent = initialText('clock');
  const progress = createElement('progress-fill');
  const toggle = createElement('toggle');
  toggle.textContent = initialText('toggle');
  const reset = createElement('reset');
  reset.textContent = initialText('reset');
  const done = createElement('done');
  done.textContent = initialText('done');
  const byId = { clock, 'progress-fill': progress, toggle, reset, done };
  const modes = [
    createElement('mode-focus', { mins: '25' }),
    createElement('mode-break', { mins: '5' }),
    createElement('mode-long', { mins: '15' }),
  ];
  modes[0].classList.add('active');

  const store = new Map();
  if (storedDone !== null) store.set('fsd_done', storedDone);
  const localStorage = {
    getItem(key) {
      if (storageThrows) throw new Error('storage disabled');
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      if (storageThrows) throw new Error('storage disabled');
      store.set(key, String(value));
    },
  };

  const callbacks = [];
  let nextHandle = 1;
  const intervals = new Map();
  const listeners = [];
  const document = {
    title: '',
    getElementById: (id) => byId[id] ?? null,
    querySelectorAll: (selector) => (selector === '.modes button' ? modes : []),
    addEventListener: () => {},
  };
  const window = {
    addEventListener: (event, fn) => {
      if (event === 'keydown') listeners.push(fn);
    },
  };
  const setInterval = (fn, ms) => {
    assert.equal(ms, 1000, 'timer should tick once per second');
    const handle = nextHandle++;
    intervals.set(handle, fn);
    return handle;
  };
  const clearInterval = (handle) => { intervals.delete(handle); };

  vm.runInNewContext(extractInlineScript(html), {
    document, window, localStorage, setInterval, clearInterval,
    Number, Math, String, Array, Boolean, Error,
  });

  const tick = (times = 1) => {
    for (let i = 0; i < times; i++) {
      const active = [...intervals.values()];
      assert.equal(active.length, 1, 'exactly one interval should be active while running');
      active[0]();
    }
  };
  const key = (code, name, modifiers = {}) => {
    const event = { code, key: name, ...modifiers, preventDefault() { this.defaultPrevented = true; } };
    for (const fn of listeners) fn(event);
    return event;
  };

  return { clock, progress, toggle, reset, done, modes, document, store, intervals, tick, key, callbacks };
}

test('renders initial 25:00 state with full progress and zero sprints', () => {
  const h = createHarness();
  assert.equal(h.clock.textContent, '25:00');
  assert.equal(h.progress.style.width, '100%');
  assert.equal(h.done.textContent, '0');
  assert.equal(h.toggle.textContent, 'Start');
  assert.equal(h.toggle.getAttribute('aria-pressed'), 'false');
  assert.equal(h.intervals.size, 0);
});

test('hydrates completed sprint count from localStorage and ignores invalid values', () => {
  assert.equal(createHarness({ storedDone: '7' }).done.textContent, '7');
  assert.equal(createHarness({ storedDone: '-4' }).done.textContent, '0');
  assert.equal(createHarness({ storedDone: 'NaN' }).done.textContent, '0');
  assert.equal(createHarness({ storedDone: '3.9' }).done.textContent, '3');
});

test('start, pause, resume, and reset control the countdown cleanly', () => {
  const h = createHarness();
  h.toggle.onclick();
  assert.equal(h.toggle.textContent, 'Pause');
  assert.equal(h.toggle.getAttribute('aria-pressed'), 'true');
  assert.equal(h.document.title, '25:00 · FocusSprintDeck');

  h.tick(3);
  assert.equal(h.clock.textContent, '24:57');
  assert.equal(h.document.title, '24:57 · FocusSprintDeck');

  h.toggle.onclick();
  assert.equal(h.toggle.textContent, 'Start');
  assert.equal(h.intervals.size, 0);

  h.toggle.onclick();
  h.tick(1);
  assert.equal(h.clock.textContent, '24:56');

  h.reset.onclick();
  assert.equal(h.clock.textContent, '25:00');
  assert.equal(h.intervals.size, 0);
  assert.equal(h.document.title, 'FocusSprintDeck — Distraction-free Sprint Timer');
});

test('completing a sprint increments and persists the counter exactly once', () => {
  const h = createHarness({ storedDone: '2' });
  h.modes[1].onclick(); // 5-minute break
  assert.equal(h.clock.textContent, '05:00');
  h.toggle.onclick();
  h.tick(5 * 60);
  assert.equal(h.clock.textContent, '00:00');
  assert.equal(h.done.textContent, '3');
  assert.equal(h.store.get('fsd_done'), '3');
  assert.equal(h.intervals.size, 0);
  assert.equal(h.toggle.textContent, 'Start');

  // Restarting after completion reloads the full duration without double counting.
  h.toggle.onclick();
  h.tick(1);
  assert.equal(h.clock.textContent, '04:59');
  assert.equal(h.done.textContent, '3');
});

test('mode buttons and number keys update duration, progress, and active state', () => {
  const h = createHarness();
  h.modes[2].onclick();
  assert.equal(h.clock.textContent, '15:00');
  assert.equal(h.modes[2].classList.contains('active'), true);
  assert.equal(h.modes[2].getAttribute('aria-pressed'), 'true');
  assert.equal(h.modes[0].classList.contains('active'), false);

  h.key('Digit2', '2');
  assert.equal(h.clock.textContent, '05:00');
  assert.equal(h.modes[1].classList.contains('active'), true);

  h.key('Digit1', '1');
  assert.equal(h.clock.textContent, '25:00');
  assert.equal(h.modes[0].classList.contains('active'), true);
});

test('Space and R keyboard shortcuts work and prevent default browser behavior', () => {
  const h = createHarness();
  const space = h.key('Space', ' ');
  assert.equal(space.defaultPrevented, true);
  assert.equal(h.toggle.textContent, 'Pause');
  h.tick(2);
  assert.equal(h.clock.textContent, '24:58');

  const r = h.key('KeyR', 'r');
  assert.equal(r.defaultPrevented, true);
  assert.equal(h.clock.textContent, '25:00');
  assert.equal(h.intervals.size, 0);

  h.key('Space', ' ');
  assert.equal(h.toggle.textContent, 'Pause');
  h.key('Space', ' ');
  assert.equal(h.toggle.textContent, 'Start');
});

test('modified key events are ignored so browser shortcuts remain usable', () => {
  const h = createHarness();
  for (const modifiers of [{ ctrlKey: true }, { altKey: true }, { metaKey: true }]) {
    const space = h.key('Space', ' ', modifiers);
    assert.equal(space.defaultPrevented, undefined);
    assert.equal(h.toggle.textContent, 'Start');
    h.key('KeyR', 'r', modifiers);
    h.key('Digit2', '2', modifiers);
    assert.equal(h.clock.textContent, '25:00');
    assert.equal(h.intervals.size, 0);
  }
});

test('switching mode while running stops the previous timer', () => {
  const h = createHarness();
  h.toggle.onclick();
  h.tick(2);
  h.modes[1].onclick();
  assert.equal(h.intervals.size, 0);
  assert.equal(h.clock.textContent, '05:00');
  assert.equal(h.progress.style.width, '100%');
  h.toggle.onclick();
  h.tick(1);
  assert.equal(h.clock.textContent, '04:59');
});

test('works when localStorage throws (private browsing)', () => {
  const h = createHarness({ storageThrows: true });
  assert.equal(h.done.textContent, '0');
  h.modes[1].onclick();
  h.toggle.onclick();
  assert.doesNotThrow(() => h.tick(5 * 60));
  assert.equal(h.done.textContent, '1');
});

test('index.html keeps the zero-dependency single-file contract', () => {
  assert.equal(/<(link|script)[^>]+(src|href)=["']https?:/i.test(html), false);
  assert.equal(html.includes('data:image/svg+xml'), true);
  assert.match(html, /aria-live="polite"/);
  assert.match(html, /role="timer"/);
  assert.match(html, /:focus-visible/);
  assert.match(html, /prefers-reduced-motion/);
  assert.match(html, /name="color-scheme"/);
});

test('README follows the showcase style and references only local assets', () => {
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  assert.match(readme, /^<div align="center">/);
  assert.match(readme, /<img src="\.\/assets\/logo\.svg"[^>]*width="76"/);
  assert.match(readme, /<img src="\.\/assets\/preview\.svg"[^>]*width="780"/);
  assert.match(readme, /<h1>FocusSprintDeck<\/h1>/);
  assert.match(readme, /img\.shields\.io/);
  assert.match(readme, /^> If FocusSprintDeck/m);
  assert.match(readme, /^## Highlights$/m);
  assert.match(readme, /^## Quick Start$/m);
  assert.match(readme, /^## Keyboard Shortcuts$/m);
  assert.match(readme, /^## Project Structure$/m);
  assert.match(readme, /^## Development & Testing$/m);
  assert.match(readme, /^## License$/m);
  for (const file of [
    './assets/banner.svg', './assets/logo.svg', './assets/preview.svg', './assets/shortcuts.svg',
    'LICENSE', 'CHANGELOG.md',
  ]) {
    assert.ok(readme.includes(file), `README should reference ${file}`);
    assert.ok(existsSync(join(root, file.replace(/^\.\//, ''))), `referenced file ${file} must exist`);
  }
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
  assert.ok(readme.includes(`version-${pkg.version}`), 'README version badge must match package.json');
  const localImages = [...readme.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)].map((m) => m[1]);
  assert.equal(localImages.length, 10);
  for (const src of localImages) {
    assert.ok(
      src.startsWith('./assets/') || src.startsWith('https://img.shields.io/'),
      `unexpected image source: ${src}`,
    );
  }
  assert.match(readme, /version-1\.1\.0/);
  const remoteImages = [...readme.matchAll(/<img\b[^>]*\bsrc=["'](https?:\/\/[^"']+)["']/gi)]
    .map((m) => m[1])
    .filter((url) => !url.startsWith('https://img.shields.io/'));
  assert.deepEqual(remoteImages, [], 'README must embed only local images plus shields.io badges');
  assert.equal(/https?:\/\/[^"'\s)]+\.(png|jpe?g|gif|webp)/i.test(readme), false);
});

test('LICENSE and CHANGELOG use consistent metadata and 2026 dates', () => {
  const license = readFileSync(join(root, 'LICENSE'), 'utf8');
  const changelog = readFileSync(join(root, 'CHANGELOG.md'), 'utf8');
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

  assert.match(license, /^MIT License$/m);
  assert.match(license, /Copyright \(c\) 2026 saimenref/);
  assert.equal(pkg.name, 'focus-sprint-deck');
  assert.equal(pkg.version, '1.1.0');
  assert.equal(pkg.license, 'MIT');
  assert.equal(Object.keys(pkg.dependencies ?? {}).length, 0);
  assert.equal(Object.keys(pkg.devDependencies ?? {}).length, 0);
  assert.match(changelog, /^# Changelog$/m);
  assert.match(changelog, /## \[1\.1\.0\] - 2026-12-25/);
  assert.match(changelog, /## \[1\.0\.0\] - 2026-12-14/);
  assert.match(changelog, /## \[Unreleased\]/);
  assert.equal(/\b20(?!26)\d{2}\b/.test(license + changelog), false, 'years must match the current year');
});

test('all SVG assets are valid XML with viewBox and no remote references', () => {
  for (const file of ['assets/banner.svg', 'assets/logo.svg', 'assets/preview.svg', 'assets/shortcuts.svg']) {
    const svg = readFileSync(join(root, file), 'utf8');
    assert.match(svg, /^<svg\s+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
    assert.match(svg, /viewBox="[\d\s-]+"/);
    assert.match(svg, /<\/svg>\s*$/);
    assert.equal(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/.test(svg), false, `${file} has a remote reference`);
    assert.equal(/<script|onload=/i.test(svg), false, `${file} must be static vector art`);
  }
});
