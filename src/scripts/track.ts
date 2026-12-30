/**
 * Anonymous visit stats for the private dashboard at /hq/ (see counter/worker.js).
 * Sends: an anonymous random id, referrer, ?for= / ?role= from tailored links, device type,
 * language, time zone, sections read and actions taken. Never sends anything typed into the page.
 * Off when no counter URL is configured, for bots, and for the site owner's own browser.
 * With Do Not Track / Global Privacy Control on, the visit is only counted.
 */
type Ev = { t: number; n: string; d: string };

const endpoint = document.querySelector<HTMLMetaElement>('meta[name="counter"]')?.content || '';
const t0 = Date.now();
const events: Ev[] = [];
const sections = new Set<string>();
let maxScroll = 0;
let live = false;
let sid = '';

const rid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
const store = (k: string, make: () => string) => {
  try {
    let v = localStorage.getItem(k);
    if (!v) localStorage.setItem(k, (v = make()));
    return v;
  } catch {
    return make();
  }
};
const isOwner = () => {
  try {
    return localStorage.getItem('hq-me') === '1';
  } catch {
    return false;
  }
};

/** Record an action, e.g. track('resume') or track('fit', '82% Strong fit'). */
export function track(name: string, detail = '') {
  if (!live || events.length >= 150) return;
  // One entry per action and detail is enough.
  if (events.some((e) => e.n === name && e.d === detail)) return;
  events.push({ t: Date.now() - t0, n: name, d: detail.slice(0, 120) });
}

function flush() {
  if (!live) return;
  const body = JSON.stringify({
    sid,
    duration: Math.round((Date.now() - t0) / 1000),
    scroll: maxScroll,
    sections: [...sections],
    events,
  });
  // text/plain keeps this a "simple" request: no CORS preflight, works in sendBeacon.
  const blob = new Blob([body], { type: 'text/plain' });
  if (!navigator.sendBeacon?.(endpoint + '/t/ping', blob)) {
    fetch(endpoint + '/t/ping', { method: 'POST', body, keepalive: true, headers: { 'content-type': 'text/plain' } }).catch(() => {});
  }
}

export function initTrack() {
  if (!endpoint || isOwner()) return;
  if (navigator.webdriver || /bot|crawl|spider|headless|preview/i.test(navigator.userAgent)) return;

  const q = new URLSearchParams(location.search);
  const dnt = (navigator as any).globalPrivacyControl === true || navigator.doNotTrack === '1';
  sid = rid();
  let ref = '';
  try {
    if (document.referrer) {
      const r = new URL(document.referrer);
      if (r.host !== location.host) ref = r.host + r.pathname.slice(0, 60);
    }
  } catch {}
  const utm = ['utm_source', 'utm_medium', 'utm_campaign'].map((k) => q.get(k)).filter(Boolean).join(' / ');

  fetch(endpoint + '/t/start', {
    method: 'POST',
    headers: { 'content-type': 'text/plain' },
    body: JSON.stringify({
      sid,
      vid: store('hq-vid', rid),
      dnt,
      ref,
      for: q.get('for') || q.get('company') || '',
      role: q.get('role') || '',
      utm,
      path: location.pathname + (q.has('fit') ? '?fit' : ''),
      device: matchMedia('(pointer: coarse)').matches ? (innerWidth < 760 ? 'phone' : 'tablet') : 'desktop',
      lang: navigator.language,
      tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
    }),
  })
    .then((r) => r.json())
    .then((r) => {
      live = !!r.ok && !dnt;
      if (live && q.has('fit')) track('opened-shared-fit');
    })
    .catch(() => {});

  // Sections read: at least 40% on screen for 1.5 s.
  const timers = new Map<Element, number>();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const id = (e.target as HTMLElement).id;
        if (e.isIntersecting) timers.set(e.target, window.setTimeout(() => sections.add(id), 1500));
        else clearTimeout(timers.get(e.target));
      }
    },
    { threshold: 0.4 },
  );
  document.querySelectorAll('main section[id]').forEach((s) => io.observe(s));

  addEventListener(
    'scroll',
    () => {
      const h = document.documentElement.scrollHeight - innerHeight;
      if (h > 0) maxScroll = Math.max(maxScroll, Math.round((scrollY / h) * 100));
    },
    { passive: true },
  );

  // Clicks worth knowing about.
  document.addEventListener(
    'click',
    (e) => {
      const el = (e.target as Element).closest<HTMLElement>('a, button');
      if (!el) return;
      const href = el.getAttribute('href') || '';
      const text = (el.textContent || '').trim().slice(0, 60);
      if (/\.pdf($|\?)/i.test(href)) track('resume');
      else if (href.startsWith('mailto:')) track('email', text);
      else if (/linkedin\.com/.test(href)) track('linkedin');
      else if (/github\.com/.test(href)) track('github', href.replace(/^https?:\/\/github\.com\//, '').slice(0, 60));
      else if (/substack\.com/.test(href)) track('substack');
      else if (el.hasAttribute('data-copy')) track('copy-email');
      else if (el.hasAttribute('data-book-open')) track('booking');
      else if (el.hasAttribute('data-demo-open')) track('demo', el.dataset.demoOpen || '');
      else if (el.hasAttribute('data-tour-start')) track('tour');
      else if (el.hasAttribute('data-ask-open')) track('ask-open');
      else if (el.dataset.dialogOpen?.startsWith('letter-')) track('letter', el.closest('li, article')?.querySelector('h3')?.textContent?.trim() || '');
      else if (el.getAttribute('role') === 'tab' && el.closest('#answers')) track('answer', text.replace(/^Q\d+\s*/, ''));
      else if (el.hasAttribute('data-arch-step') || el.hasAttribute('data-arch-play')) track('diagram', el.closest('.file')?.id || '');
      else if (el.closest('.file') && el.tagName === 'A' && !href.startsWith('#')) track('case-link', href.slice(0, 80));
    },
    { capture: true },
  );

  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush());
  addEventListener('pagehide', flush);
  // Long visits: save progress every 30 s too.
  setInterval(() => document.visibilityState === 'visible' && flush(), 30000);
}
