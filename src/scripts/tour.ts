/**
 * The 60-second guided tour: spotlights each part of the page in turn,
 * advances on its own, and can read each step aloud (browser speech, free).
 */
type Step = { sel: string; title: string; text: string };

const STEP_MS = 8000;

export function initTour(root: HTMLElement) {
  const steps = JSON.parse(root.dataset.steps!) as Step[];
  const spot = root.querySelector<HTMLElement>('[data-tour-spot]')!;
  const title = root.querySelector('[data-tour-title]')!;
  const text = root.querySelector('[data-tour-text]')!;
  const n = root.querySelector('[data-tour-n]')!;
  const bar = root.querySelector<HTMLElement>('[data-tour-progress]')!;
  const next = root.querySelector<HTMLButtonElement>('[data-tour-next]')!;
  const back = root.querySelector<HTMLButtonElement>('[data-tour-back]')!;
  const voiceBtn = root.querySelector<HTMLButtonElement>('[data-tour-voice]')!;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canSpeak = 'speechSynthesis' in window;
  if (!canSpeak) voiceBtn.hidden = true;

  let i = 0;
  let timer = 0;
  let raf = 0;
  let voice = false;
  let target: HTMLElement | null = null;
  let started = 0;

  const place = () => {
    if (!target) return;
    const r = target.getBoundingClientRect();
    const pad = 8;
    const top = Math.max(r.top - pad, 8);
    const bottom = Math.min(r.bottom + pad, innerHeight - 8);
    spot.style.top = `${top}px`;
    spot.style.left = `${Math.max(r.left - pad, 8)}px`;
    spot.style.width = `${Math.min(r.width + pad * 2, innerWidth - 16)}px`;
    spot.style.height = `${Math.max(0, bottom - top)}px`;
  };
  const loop = () => {
    place();
    const k = Math.min(1, (performance.now() - started) / STEP_MS);
    bar.style.width = `${k * 100}%`;
    raf = requestAnimationFrame(loop);
  };

  const speak = (s: Step) => {
    if (!canSpeak) return;
    speechSynthesis.cancel();
    if (!voice) return;
    const u = new SpeechSynthesisUtterance(`${s.title}. ${s.text}`);
    u.rate = 1.05;
    speechSynthesis.speak(u);
  };

  const go = (k: number) => {
    if (k < 0) k = 0;
    if (k >= steps.length) return end();
    i = k;
    const s = steps[i];
    target = document.querySelector<HTMLElement>(s.sel);
    title.textContent = s.title;
    text.textContent = s.text;
    n.textContent = String(i + 1);
    back.disabled = i === 0;
    next.textContent = i === steps.length - 1 ? 'Finish' : 'Next';
    if (target) {
      const lenis = (window as any).__lenis;
      // Keep the spotlit part in the upper area, clear of the caption card.
      const offset = -(document.querySelector('.site-header')?.getBoundingClientRect().height || 72) - 24;
      if (lenis && !reduce) lenis.scrollTo(target, { offset, duration: 1.1 });
      else window.scrollTo({ top: target.getBoundingClientRect().top + scrollY + offset, behavior: reduce ? 'auto' : 'smooth' });
    }
    speak(s);
    started = performance.now();
    clearTimeout(timer);
    timer = window.setTimeout(() => go(i + 1), STEP_MS);
  };

  const start = () => {
    root.hidden = false;
    cancelAnimationFrame(raf);
    loop();
    go(0);
    next.focus();
    document.dispatchEvent(new CustomEvent('tour:start'));
  };
  const end = () => {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    if (canSpeak) speechSynthesis.cancel();
    root.hidden = true;
    target = null;
  };

  next.addEventListener('click', () => go(i + 1));
  back.addEventListener('click', () => go(i - 1));
  root.querySelector('[data-tour-exit]')!.addEventListener('click', end);
  voiceBtn.addEventListener('click', () => {
    voice = !voice;
    voiceBtn.setAttribute('aria-pressed', String(voice));
    voiceBtn.textContent = `Narrate: ${voice ? 'on' : 'off'}`;
    speak(steps[i]);
    // Give the narration time to finish before moving on.
    started = performance.now();
    clearTimeout(timer);
    timer = window.setTimeout(() => go(i + 1), STEP_MS);
  });
  addEventListener('keydown', (e) => {
    if (root.hidden) return;
    if (e.key === 'Escape') end();
    else if (e.key === 'ArrowRight') go(i + 1);
    else if (e.key === 'ArrowLeft') go(i - 1);
  });
  document.addEventListener('click', (e) => {
    const t = (e.target as HTMLElement).closest('[data-tour-start]');
    if (!t) return;
    e.preventDefault();
    start();
  });
  document.addEventListener('tour:open', start);
}
