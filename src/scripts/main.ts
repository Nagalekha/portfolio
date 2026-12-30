/**
 * Small, dependency-free enhancements. The page is fully usable without them.
 */
import { initTailor } from './tailor';
import { initTrack } from './track';

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Modifier key label: ⌘ on Apple, Ctrl elsewhere */
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
if (!isMac) $$('[data-mod]').forEach((el) => (el.textContent = 'Ctrl'));

/* Mode: night (default, "Dark"), day ("Light"), plain */
type Mode = 'night' | 'day' | 'plain';
const modeButtons = $$<HTMLButtonElement>('[data-mode-set]');
const pill = $('.mode-pill');
function syncModeUI() {
  const mode = root.dataset.mode as Mode;
  modeButtons.forEach((b) => {
    const on = b.dataset.modeSet === mode;
    b.setAttribute('aria-checked', String(on));
    if (on && pill) {
      pill.style.width = `${b.offsetWidth}px`;
      pill.style.transform = `translateX(${b.offsetLeft}px)`;
    }
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim() || '#0b0a09');
}
function applyMode(mode: Mode) {
  root.dataset.mode = mode;
  try {
    localStorage.setItem('theme', mode);
  } catch {}
  syncModeUI();
  document.dispatchEvent(new CustomEvent('modechange'));
}
/** Switch theme with a circle that grows from the click (View Transitions API). */
function setMode(mode: Mode, from?: { x: number; y: number }) {
  if (mode === root.dataset.mode) return;
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (!doc.startViewTransition || reduceMotion) return applyMode(mode);
  const x = from?.x ?? innerWidth - 80;
  const y = from?.y ?? 36;
  root.style.setProperty('--vt-x', `${x}px`);
  root.style.setProperty('--vt-y', `${y}px`);
  root.style.setProperty('--vt-r', `${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px`);
  doc.startViewTransition(() => applyMode(mode));
}
modeButtons.forEach((b) =>
  b.addEventListener('click', (e) => setMode(b.dataset.modeSet as Mode, { x: e.clientX, y: e.clientY })),
);
syncModeUI();
addEventListener('resize', syncModeUI);
document.fonts?.ready.then(syncModeUI);

/* Toast */
const toastEl = $('[data-toast]');
let toastTimer: number | undefined;
function toast(msg: string) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toastEl.classList.remove('is-visible'), 2000);
}

/* Copy to clipboard */
async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast('Email copied to clipboard');
    return true;
  } catch {
    window.location.href = `mailto:${text}`;
    return false;
  }
}
$$<HTMLButtonElement>('[data-copy]').forEach((btn) =>
  btn.addEventListener('click', async () => {
    if (await copy(btn.dataset.copy!)) {
      btn.classList.add('is-copied');
      const label = $('[data-copy-label]', btn);
      if (label) label.textContent = 'Copied';
      setTimeout(() => {
        btn.classList.remove('is-copied');
        if (label) label.textContent = 'Copy';
      }, 2000);
    }
  }),
);

/* Local time in Boston */
const clocks = $$('[data-clock]');
if (clocks.length) {
  const fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
  const tick = () => clocks.forEach((c) => (c.textContent = fmt.format(new Date())));
  tick();
  setInterval(tick, 30_000);
}

/* Header border on scroll */
const navLinks = $$<HTMLAnchorElement>('[data-nav]');
const header = $('[data-header]');
const progress = $('[data-progress]');
let lastY = window.scrollY;
const onScroll = () => {
  const y = window.scrollY;
  header?.classList.toggle('is-scrolled', y > 8);
  // Tuck the header away while reading down; bring it back on any scroll up.
  header?.classList.toggle('is-hidden', y > lastY && y > 600 && !document.querySelector('dialog[open]'));
  lastY = y;
  const max = document.documentElement.scrollHeight - innerHeight;
  progress?.style.setProperty('--progress', String(max > 0 ? y / max : 0));
  if (window.scrollY <= 200) navLinks.forEach((a) => a.classList.remove('is-active'));
};
onScroll();
addEventListener('scroll', onScroll, { passive: true });

/* Active section in nav */
const sections = navLinks.map((a) => document.getElementById(a.dataset.nav!)).filter(Boolean) as HTMLElement[];
if ('IntersectionObserver' in window && sections.length) {
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && window.scrollY > 200) {
          navLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.nav === e.target.id));
        }
      });
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  sections.forEach((s) => io.observe(s));
}

/* Reveal on scroll */
const revealEls = $$('[data-reveal]');
if (reduceMotion || !('IntersectionObserver' in window)) {
  revealEls.forEach((el) => el.classList.add('is-visible'));
} else {
  const ro = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          ro.unobserve(e.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.05 },
  );
  revealEls.forEach((el) => ro.observe(el));
}

/* Dialogs (full recommendation letters) */
function wireDialog(dlg: HTMLDialogElement) {
  dlg.addEventListener('click', (e) => {
    // Click on the backdrop closes it.
    if (e.target === dlg) dlg.close();
  });
  $$('[data-dialog-close]', dlg).forEach((b) => b.addEventListener('click', () => dlg.close()));
}
$$<HTMLButtonElement>('[data-dialog-open]').forEach((btn) => {
  const dlg = document.getElementById(btn.dataset.dialogOpen!) as HTMLDialogElement | null;
  if (!dlg) return;
  wireDialog(dlg);
  btn.addEventListener('click', () => {
    dlg.showModal();
    document.dispatchEvent(new CustomEvent('letter:open'));
  });
});

/* Command palette */
const palette = $<HTMLDialogElement>('#palette');
if (palette) {
  const input = $<HTMLInputElement>('[data-palette-input]', palette)!;
  const items = $$<HTMLLIElement>('.p-item', palette);
  const empty = $('[data-palette-empty]', palette)!;
  let visible = items.slice();
  let index = 0;

  const select = (i: number) => {
    if (!visible.length) return;
    index = (i + visible.length) % visible.length;
    items.forEach((it) => it.setAttribute('aria-selected', 'false'));
    const cur = visible[index];
    cur.setAttribute('aria-selected', 'true');
    cur.scrollIntoView({ block: 'nearest' });
  };

  const filter = () => {
    const q = input.value.trim().toLowerCase();
    visible = items.filter((it) => {
      const show = !q || q.split(/\s+/).every((w) => it.dataset.search!.includes(w));
      it.hidden = !show;
      return show;
    });
    empty.hidden = visible.length > 0;
    select(0);
  };

  const open = () => {
    if (palette.open) return;
    input.value = '';
    filter();
    palette.showModal();
    document.dispatchEvent(new CustomEvent('palette:open'));
    input.focus();
  };

  const run = (it: HTMLLIElement) => {
    const { action, value } = it.dataset;
    palette.close();
    if (action === 'goto' && value) {
      const target = document.getElementById(value);
      const lenis = (window as any).__lenis;
      if (target && lenis) lenis.scrollTo(target, { offset: -72 });
      else target?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', `#${value}`);
    } else if (action === 'open' && value) {
      window.open(value, '_blank', 'noopener');
    } else if (action === 'copy' && value) {
      copy(value);
    } else if (action === 'mode' && value) {
      setMode(value as Mode);
    } else if (action === 'confetti') {
      document.dispatchEvent(new CustomEvent('fun:confetti'));
    } else if (action === 'demo' && value) {
      setTimeout(() => document.querySelector<HTMLButtonElement>(`[data-demo-open="${value}"]`)?.click(), 50);
    } else if (action === 'tour') {
      setTimeout(() => document.dispatchEvent(new CustomEvent('tour:open')), 50);
    } else if (action === 'ask') {
      setTimeout(() => document.dispatchEvent(new CustomEvent('ask:open')), 50);
    } else if (action === 'achievements') {
      document.dispatchEvent(new CustomEvent('fun:achievements'));
    }
  };

  input.addEventListener('input', filter);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      select(index + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      select(index - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (visible[index]) run(visible[index]);
    }
  });
  items.forEach((it) => {
    it.addEventListener('click', () => run(it));
    it.addEventListener('mousemove', () => {
      const i = visible.indexOf(it);
      if (i !== index) select(i);
    });
  });
  palette.addEventListener('click', (e) => {
    if (e.target === palette) palette.close();
  });

  $$('[data-palette-open]').forEach((b) => b.addEventListener('click', open));
  addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement;
    const typing = target.matches('input, textarea, [contenteditable="true"]');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      palette.open ? palette.close() : open();
    } else if (e.key === '/' && !typing && !palette.open) {
      e.preventDefault();
      open();
    }
  });
}

/* Cursor-following glow on cards */
if (matchMedia('(hover: hover)').matches) {
  $$('[data-glow]').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', `${e.clientX - r.left}px`);
      card.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });
}

/* Tailored links (?for=Company&role=sre) */
initTailor();
initTrack();

/* Fun layer: achievements, confetti, fun facts, easter eggs */
const fun = import('./play');

/* 3D emblem in the hero (three.js, loaded after first paint) */
const emblemCanvas = $<HTMLCanvasElement>('[data-emblem]');
if (emblemCanvas && root.dataset.mode !== 'plain') {
  const hitCount = $('[data-hit-count]');
  let hits = 0;
  const startEmblem = () =>
    Promise.all([import('./emblem'), fun])
      .then(([em, f]) => {
        const api = em.startEmblem(emblemCanvas, reduceMotion, {
          onHit: (x, y) => {
            f.pow(x, y);
            hits++;
            if (hitCount) hitCount.textContent = `· ${hits} hit${hits === 1 ? '' : 's'}`;
            if (hits >= 5) f.unlock('pop');
          },
        });
        if (!api) return;
        root.classList.add('emblem-ready');
        $('[data-emblem-hit]')?.addEventListener('click', () => api.hit());
        document.addEventListener('fun:shake', () => api.hit());
      })
      .catch(() => {});
  if ('requestIdleCallback' in window) (window as any).requestIdleCallback(startEmblem, { timeout: 600 });
  else setTimeout(startEmblem, 200);
}

/* The game: loaded when its section gets close */
const gameRoot = $('[data-game]');
if (gameRoot) {
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      Promise.all([import('./game'), fun])
        .then(([g, f]) => g.startGame(gameRoot, { unlock: f.unlock, pow: f.pow, burstAt: f.burstAt }, reduceMotion))
        .catch(() => {});
    },
    { rootMargin: '600px 0px' },
  );
  io.observe(gameRoot);
}

/* Motion layer: smooth scroll, intro, pinned story, cursor... */
if (!reduceMotion) {
  import('./fx')
    .then((m) => m.initFx())
    .catch(() => root.classList.remove('fx-pending'));
}
