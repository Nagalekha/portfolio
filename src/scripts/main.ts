/**
 * Small, dependency-free enhancements. The page is fully usable without them.
 */
const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Modifier key label: ⌘ on Apple, Ctrl elsewhere */
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
if (!isMac) $$('[data-mod]').forEach((el) => (el.textContent = 'Ctrl'));

/* Mode: night (default), day, plain */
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
function setMode(mode: Mode) {
  root.dataset.mode = mode;
  try {
    localStorage.setItem('mode', mode);
  } catch {}
  syncModeUI();
  document.dispatchEvent(new CustomEvent('modechange'));
}
modeButtons.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.modeSet as Mode)));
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
const clock = $('[data-clock]');
if (clock) {
  const fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/New_York' });
  const tick = () => (clock.textContent = fmt.format(new Date()));
  tick();
  setInterval(tick, 30_000);
}

/* Header border on scroll */
const navLinks = $$<HTMLAnchorElement>('[data-nav]');
const header = $('[data-header]');
const onScroll = () => {
  header?.classList.toggle('is-scrolled', window.scrollY > 8);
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
  btn.addEventListener('click', () => dlg.showModal());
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
    input.focus();
  };

  const run = (it: HTMLLIElement) => {
    const { action, value } = it.dataset;
    palette.close();
    if (action === 'goto' && value) {
      const target = document.getElementById(value);
      target?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
      history.replaceState(null, '', `#${value}`);
    } else if (action === 'open' && value) {
      window.open(value, '_blank', 'noopener');
    } else if (action === 'copy' && value) {
      copy(value);
    } else if (action === 'mode' && value) {
      setMode(value as Mode);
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

/* Element wheel: hovering or focusing an orb lights up its arc and fills the centre */
const wheelEl = $('[data-wheel]');
if (wheelEl) {
  const orbs = $$<HTMLAnchorElement>('[data-orb]', wheelEl);
  const arcs = $$<SVGPathElement>('[data-arc]', wheelEl);
  const centreDefault = $('.c-default', wheelEl);
  const centres = $$('[data-center-for]', wheelEl);
  let cycle: number | undefined;
  const activate = (key: string | null) => {
    wheelEl.classList.toggle('has-active', !!key);
    orbs.forEach((o) => o.classList.toggle('is-active', o.dataset.orb === key));
    arcs.forEach((a) => a.classList.toggle('is-active', a.dataset.arc === key));
    centres.forEach((c) => (c.hidden = c.dataset.centerFor !== key));
    if (centreDefault) centreDefault.hidden = !!key;
  };
  orbs.forEach((o) => {
    const on = () => {
      clearInterval(cycle);
      activate(o.dataset.orb!);
    };
    o.addEventListener('pointerenter', on);
    o.addEventListener('focus', on);
    o.addEventListener('pointerleave', () => activate(null));
    o.addEventListener('blur', () => activate(null));
  });
  // On touch devices, gently cycle through the elements so the wheel still tells its story.
  if (!reduceMotion && !matchMedia('(hover: hover)').matches) {
    const keys = orbs.map((o) => o.dataset.orb!);
    let i = -1;
    setTimeout(() => {
      cycle = window.setInterval(() => {
        i = (i + 1) % (keys.length + 1);
        activate(i === keys.length ? null : keys[i]);
      }, 2200);
    }, 2400);
  }
}

/* Embers: drifting motes in the four element colours behind the hero */
const canvas = $<HTMLCanvasElement>('[data-embers]');
if (canvas && !reduceMotion) {
  const ctx = canvas.getContext('2d')!;
  type P = { x: number; y: number; r: number; vx: number; vy: number; life: number; max: number; c: number; sway: number };
  let w = 0;
  let h = 0;
  let parts: P[] = [];
  let sprites: HTMLCanvasElement[] = [];
  let running = false;
  let visible = true;
  let raf = 0;

  const makeSprites = () => {
    const cs = getComputedStyle(root);
    sprites = ['--fire', '--water', '--earth', '--air', '--fire'].map((v) => {
      const col = cs.getPropertyValue(v).trim() || '#ff6b3d';
      const sc = document.createElement('canvas');
      sc.width = sc.height = 64;
      const g = sc.getContext('2d')!;
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, col);
      grad.addColorStop(0.25, col);
      grad.addColorStop(1, 'transparent');
      g.fillStyle = grad;
      g.fillRect(0, 0, 64, 64);
      return sc;
    });
  };
  const spawn = (initial = false): P => {
    const max = 380 + Math.random() * 520;
    return {
      x: Math.random() * w,
      y: initial ? Math.random() * h : h + 10,
      r: 1 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * 0.15,
      vy: -(0.18 + Math.random() * 0.5),
      life: initial ? Math.random() * max : 0,
      max,
      c: Math.floor(Math.random() * 5),
      sway: Math.random() * Math.PI * 2,
    };
  };
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.round(Math.min(90, (w * h) / 16000));
    parts = Array.from({ length: n }, () => spawn(true));
  };
  const tick = () => {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = root.dataset.mode === 'day' ? 'source-over' : 'lighter';
    for (const p of parts) {
      p.life++;
      p.sway += 0.012;
      p.x += p.vx + Math.sin(p.sway) * 0.25;
      p.y += p.vy;
      const t = p.life / p.max;
      if (t >= 1 || p.y < -20) Object.assign(p, spawn());
      const size = p.r * 6;
      ctx.globalAlpha = Math.sin(Math.min(t, 1) * Math.PI) * 0.85;
      ctx.drawImage(sprites[p.c], p.x - size / 2, p.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(tick);
  };
  const start = () => {
    if (running || root.dataset.mode === 'plain' || !visible || document.hidden) return;
    running = true;
    raf = requestAnimationFrame(tick);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };
  makeSprites();
  resize();
  start();
  addEventListener('resize', resize);
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) start();
    else stop();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  document.addEventListener('modechange', () => {
    makeSprites();
    stop();
    if (root.dataset.mode === 'plain') ctx.clearRect(0, 0, w, h);
    start();
  });
}
