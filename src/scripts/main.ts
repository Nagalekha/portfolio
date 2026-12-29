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

/* Theme */
function setTheme(t: 'light' | 'dark') {
  root.dataset.theme = t;
  try {
    localStorage.setItem('theme', t);
  } catch {}
}
function toggleTheme() {
  setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
}
$$('[data-theme-toggle]').forEach((b) => b.addEventListener('click', toggleTheme));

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
    } else if (action === 'theme') {
      toggleTheme();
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
