/**
 * The fun layer: achievements, confetti, fun facts, the Boston sky card and
 * a couple of easter eggs. Works with or without the motion layer.
 */
import { track } from './track';
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) =>
  Array.from(r.querySelectorAll<T>(s));

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
type Achv = { id: string; emoji: string; name: string; how: string };
const list: Achv[] = (window as any).__achvList || [];

/* ---------------- Confetti ---------------- */
let confettiFn: any = null;
const loadConfetti = async () => {
  if (!confettiFn) confettiFn = (await import('canvas-confetti')).default;
  return confettiFn;
};
const palette = () => {
  const cs = getComputedStyle(root);
  return ['--red', '--gold', '--fg', '--red', '--gold'].map((v) => cs.getPropertyValue(v).trim());
};
export async function confetti(opts: Record<string, unknown> = {}) {
  if (reduceMotion || root.dataset.mode === 'plain') return;
  const c = await loadConfetti();
  c({ particleCount: 90, spread: 75, startVelocity: 38, origin: { y: 0.7 }, colors: palette(), disableForReducedMotion: true, ...opts });
}
export function burstAt(x: number, y: number, colour?: string) {
  confetti({
    particleCount: 26,
    spread: 70,
    startVelocity: 22,
    scalar: 0.8,
    ticks: 120,
    origin: { x: x / innerWidth, y: y / innerHeight },
    colors: colour ? [colour, ...palette().slice(0, 3)] : palette(),
    shapes: ['circle', 'square', 'star'],
  });
}
export function bigCelebration() {
  const end = performance.now() + 1400;
  const frame = () => {
    confetti({ particleCount: 6, angle: 60, spread: 60, origin: { x: 0, y: 0.75 }, startVelocity: 55 });
    confetti({ particleCount: 6, angle: 120, spread: 60, origin: { x: 1, y: 0.75 }, startVelocity: 55 });
    if (performance.now() < end) requestAnimationFrame(frame);
  };
  frame();
}

/* ---------------- Comic burst ---------------- */
const words = ['POW!', 'BAM!', 'ZAP!', 'WHAM!', 'KRAK!', 'BOOM!'];
let wordI = 0;
export function pow(x: number, y: number, word?: string) {
  if (root.dataset.mode === 'plain') return;
  const el = document.createElement('div');
  el.className = 'pow';
  el.setAttribute('aria-hidden', 'true');
  const pts: string[] = [];
  const n = 14;
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? 0.62 + Math.random() * 0.08 : 0.92 + Math.random() * 0.08;
    const a = (i / (n * 2)) * Math.PI * 2;
    pts.push(`${(50 + Math.cos(a) * r * 50).toFixed(1)},${(50 + Math.sin(a) * r * 50).toFixed(1)}`);
  }
  el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon points="${pts.join(' ')}" fill="var(--gold)" stroke="#12141c" stroke-width="2.5" stroke-linejoin="round"/></svg><span>${word || words[wordI++ % words.length]}</span>`;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.rotate = `${(Math.random() * 16 - 8).toFixed(1)}deg`;
  document.body.appendChild(el);
  setTimeout(() => el.parentNode?.removeChild(el), reduceMotion ? 700 : 950);
}

/* ---------------- Achievements ---------------- */
const KEY = 'achievements';
const load = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
};
let got = new Set(load());
const toast = $('[data-achv-toast]');
let toastTimer = 0;
const queue: Achv[] = [];
let showing = false;

function render(justId?: string) {
  const n = got.size;
  $$('[data-achv-count]').forEach((el) => (el.textContent = `${n}/${list.length}`));
  $$('[data-achv-bar]').forEach((el) => el.style.setProperty('--p', String(n / list.length)));
  $$('[data-achv-slot]').forEach((el) => {
    const a = list[Number(el.dataset.achvSlot)];
    const on = !!a && got.has(a.id);
    el.classList.toggle('is-on', on);
    if (justId && a?.id === justId) {
      el.classList.remove('just');
      void el.offsetWidth;
      el.classList.add('just');
    }
  });
}
function showNext() {
  const a = queue.shift();
  if (!a || !toast) {
    showing = false;
    return;
  }
  showing = true;
  $('[data-achv-toast-emoji]', toast)!.textContent = a.emoji;
  $('[data-achv-toast-name]', toast)!.textContent = a.name;
  toast.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
    setTimeout(showNext, 450);
  }, 2600);
}
export function unlock(id: string) {
  if (got.has(id)) return;
  const a = list.find((x) => x.id === id);
  if (!a) return;
  got.add(id);
  track('medal', id);
  try {
    localStorage.setItem(KEY, JSON.stringify([...got]));
  } catch {}
  render(id);
  queue.push(a);
  if (!showing) showNext();
  const btn = $('[data-achv-button]');
  btn?.classList.remove('bump');
  void btn?.offsetWidth;
  btn?.classList.add('bump');
  confetti({ particleCount: 40, spread: 60, origin: { y: 0.95 }, startVelocity: 30, scalar: 0.8 });
  if (got.size === list.length) {
    setTimeout(() => {
      bigCelebration();
      queue.push({ id: 'all', emoji: '★', name: 'Every medal. You’re my favourite visitor!', how: '' });
      if (!showing) showNext();
    }, 1200);
  }
}
render();
$('[data-achv-reset]')?.addEventListener('click', () => {
  got = new Set();
  try {
    localStorage.removeItem(KEY);
  } catch {}
  render();
});

// Triggers
setTimeout(() => unlock('hello'), 1800);
document.addEventListener('modechange', () => unlock('theme'));
document.addEventListener('palette:open', () => unlock('palette'));
document.addEventListener('letter:open', () => unlock('letter'));
document.addEventListener('fun:confetti', () => bigCelebration());
document.addEventListener('fun:achievements', () => ($('#achievements') as any)?.showPopover?.());
addEventListener(
  'scroll',
  () => {
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 40) unlock('explorer');
  },
  { passive: true },
);

/* Secret: Konami code, or just type "hello" */
const konami = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
let keys: string[] = [];
addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  if (t.matches('input, textarea')) return;
  keys = [...keys, e.key.toLowerCase()].slice(-10);
  const typed = keys.join('');
  if (keys.join(',') === konami.join(',') || typed.endsWith('hello')) {
    keys = [];
    unlock('secret');
    bigCelebration();
    document.dispatchEvent(new CustomEvent('fun:shake'));
  }
});

/* ---------------- Fun facts ---------------- */
const factEl = $('[data-fact]');
if (factEl) {
  const facts: string[] = JSON.parse(factEl.dataset.facts || '[]');
  const nEl = $('[data-fact-n]');
  const btn = $('[data-fact-next]');
  let i = 0;
  let rolls = 0;
  btn?.addEventListener('click', () => {
    i = (i + 1) % facts.length;
    rolls++;
    btn.classList.remove('rolled');
    void btn.offsetWidth;
    btn.classList.add('rolled');
    factEl.animate?.(
      [
        { opacity: 0, transform: 'translateY(10px) rotate(-1deg)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: reduceMotion ? 1 : 450, easing: 'cubic-bezier(.34,1.56,.64,1)' },
    );
    factEl.textContent = facts[i];
    if (nEl) nEl.textContent = String(i + 1);
    if (rolls >= 3) unlock('facts');
  });
}

/* ---------------- What I'm probably doing in Boston right now ---------------- */
const doing = $('[data-doing]');
if (doing) {
  const hourFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/New_York' });
  const update = () => {
    const h = Number(hourFmt.format(new Date())) % 24;
    doing.textContent =
      h < 7 ? 'probably asleep' :
      h < 9 ? 'on coffee number one' :
      h < 12 ? 'deep in code' :
      h < 13 ? 'on a lunch break' :
      h < 18 ? 'shipping things' :
      h < 21 ? 'writing on Substack' :
      'dancing or making art';
  };
  update();
  setInterval(update, 60_000);
}

/* ---------------- Copy email = a little party ---------------- */
$$('[data-copy]').forEach((b) =>
  b.addEventListener('click', (e) => {
    const { clientX: x, clientY: y } = e as MouseEvent;
    pow(x, y - 30, 'COPIED!');
    burstAt(x, y);
  }),
);
