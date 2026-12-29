/**
 * Motion layer: smooth scroll, the intro, split-text reveals, the pinned
 * elements story, stacking project cards, the scroll-driven marquee, counters,
 * a soft cursor and magnetic buttons. Only loaded when motion is welcome.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

gsap.registerPlugin(ScrollTrigger);

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) =>
  Array.from(r.querySelectorAll<T>(s));

const root = document.documentElement;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

/* ---------------- Text splitting ---------------- */
function splitChars(el: HTMLElement) {
  const text = el.textContent || '';
  el.textContent = '';
  return [...text].map((c) => {
    const s = document.createElement('span');
    s.className = 'ch';
    s.textContent = c;
    el.append(s);
    return s;
  });
}

/** Wrap each word in a mask; keeps inline elements (em, strong) intact. */
function splitWords(el: HTMLElement) {
  const words: HTMLElement[] = [];
  const mask = (inner: HTMLElement) => {
    const o = document.createElement('span');
    o.className = 'sw';
    inner.classList.add('swi');
    return o;
  };
  const walk = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === Node.TEXT_NODE) {
        const frag = document.createDocumentFragment();
        for (const part of (child.textContent || '').split(/(\s+)/)) {
          if (!part) continue;
          if (/^\s+$/.test(part)) {
            frag.append(' ');
            continue;
          }
          const i = document.createElement('span');
          i.textContent = part;
          const o = mask(i);
          o.append(i);
          frag.append(o);
          words.push(i);
        }
        child.replaceWith(frag);
      } else if (child instanceof HTMLElement) {
        if (child.classList.contains('elemental-text')) {
          // Gradient text must stay one piece, so it moves as a unit.
          const o = mask(child);
          child.replaceWith(o);
          o.append(child);
          words.push(child);
        } else {
          walk(child);
        }
      }
    }
  };
  walk(el);
  return words;
}

export function initFx() {
  root.classList.add('has-fx');

  /* ---------------- Smooth scroll ---------------- */
  const lenis = new Lenis({ lerp: 0.1, anchors: { offset: -72 } });
  (window as any).__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  $$('dialog').forEach((d) => d.setAttribute('data-lenis-prevent', ''));

  /* ---------------- Intro ---------------- */
  const heroChars = $$('[data-hero-chars]').flatMap(splitChars);
  const heroLine = $('[data-hero-line]');
  const heroGlyphs = $$('[data-hero-glyphs] > span');
  const heroFade = $$('[data-hero-fade]');
  gsap.set(heroChars, { yPercent: 115, rotate: 8 });
  gsap.set(heroLine, { yPercent: 115 });
  gsap.set(heroGlyphs, { scale: 0, rotate: -90 });
  gsap.set(heroFade, { opacity: 0, y: 24 });
  root.classList.remove('fx-pending');

  const heroIn = () => {
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    tl.to(heroChars, { yPercent: 0, rotate: 0, duration: 1.4, stagger: 0.035 })
      .to(heroGlyphs, { scale: 1, rotate: 0, duration: 1.1, stagger: 0.08, ease: 'back.out(1.8)' }, 0.25)
      .to(heroLine, { yPercent: 0, duration: 1.5 }, 0.3)
      .to(heroFade, { opacity: 1, y: 0, duration: 1.2, stagger: 0.1 }, 0.55);
  };

  const pl = $('[data-preloader]');
  if (pl && root.classList.contains('pl-on')) {
    lenis.stop();
    const count = $('[data-pl-count]', pl)!;
    const glyphs = $$('.pl-glyphs > span', pl);
    const state = { v: 0 };
    gsap
      .timeline()
      .to(state, {
        v: 100,
        duration: 1.6,
        ease: 'power2.inOut',
        onUpdate: () => {
          const v = Math.round(state.v);
          count.textContent = String(v).padStart(2, '0');
          glyphs.forEach((g, i) => g.classList.toggle('on', v >= (i + 1) * 22));
        },
      })
      .to(pl, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, '+=0.15')
      .add(heroIn, '-=0.45')
      .add(() => {
        root.classList.remove('pl-on');
        lenis.start();
        try {
          sessionStorage.setItem('seen', '1');
        } catch {}
      });
  } else {
    root.classList.remove('pl-on');
    heroIn();
  }

  /* Hero drifts away as you scroll */
  const hero = $('[data-hero]');
  if (hero) {
    gsap.to('[data-hero-inner]', {
      yPercent: 14,
      opacity: 0.15,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
    gsap.to('[data-fluid]', {
      scale: 1.15,
      ease: 'none',
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true },
    });
  }

  /* ---------------- Split headings ---------------- */
  $$('[data-split]').forEach((el) => {
    const words = splitWords(el);
    gsap.set(words, { yPercent: 110 });
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () => gsap.to(words, { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.06 }),
    });
  });

  /* ---------------- Marquee driven by scroll velocity ---------------- */
  const track = $('[data-marquee]');
  if (track) {
    let x = 0;
    let dir = 1;
    let half = track.scrollWidth / 2;
    addEventListener('resize', () => (half = track.scrollWidth / 2));
    lenis.on('scroll', (l: Lenis) => {
      if (l.direction) dir = l.direction;
    });
    gsap.ticker.add(() => {
      const v = Math.min(Math.abs(lenis.velocity), 60);
      x -= (0.6 + v * 0.35) * dir;
      if (x <= -half) x += half;
      if (x > 0) x -= half;
      track.style.transform = `translate3d(${x}px,0,0)`;
    });
  }

  /* ---------------- Counters ---------------- */
  $$('[data-count]').forEach((el) => {
    const n = Number(el.dataset.count);
    const o = { v: 0 };
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el,
      start: 'top 90%',
      once: true,
      onEnter: () =>
        gsap.to(o, {
          v: n,
          duration: 2,
          ease: 'expo.out',
          onUpdate: () => (el.textContent = String(Math.round(o.v))),
        }),
    });
  });

  const mm = gsap.matchMedia();

  /* ---------------- Pinned elements story ---------------- */
  const els = $('[data-els]');
  if (els) {
    mm.add('(min-width: 960px)', () => {
      els.classList.add('is-pinned');
      const stage = $('[data-els-stage]', els)!;
      const panels = $$('[data-panel]', els);
      const orbs = $$('[data-orb]', els);
      const cores = $$('[data-core]', els);
      const steps = $$('[data-step]', els);
      const arcs = $$<SVGPathElement>('[data-arc]', els);
      const wheel = $('[data-els-wheel]', els)!;
      const core = $('.core', els);
      const keys = ['water', 'earth', 'fire', 'air'];
      const n = panels.length;
      let current = -1;
      const rot = { v: 0 };
      const setRot = gsap.quickTo(rot, 'v', {
        duration: 0.9,
        ease: 'power3.out',
        onUpdate: () => {
          wheel.style.rotate = `${rot.v}deg`;
          orbs.forEach((o) => (o.style.rotate = `${-rot.v}deg`));
          if (core) core.style.rotate = `${-rot.v}deg`;
        },
      });

      const show = (i: number) => {
        if (i === current) return;
        const prev = panels[current];
        current = i;
        els.style.setProperty('--cur', `var(--${keys[i]})`);
        [panels, orbs, cores, steps].forEach((list) => list.forEach((el, j) => el.classList.toggle('is-active', j === i)));
        if (prev) gsap.set(prev, { clearProps: 'opacity' });
        const p = panels[i];
        const name = $('.p-mask > span', p);
        const rest = $$('.p-head, .p-disc, .p-line, .p-desc, .chips, .p-usage', p);
        gsap.fromTo(name, { yPercent: 110 }, { yPercent: 0, duration: 1, ease: 'expo.out' });
        gsap.fromTo(rest, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.8, stagger: 0.05, ease: 'power3.out' });
      };
      show(0);

      const st = ScrollTrigger.create({
        trigger: stage,
        pin: true,
        start: 'top top',
        end: () => `+=${innerHeight * (n - 0.2)}`,
        scrub: true,
        onUpdate: (self) => {
          const f = self.progress * n;
          show(Math.min(n - 1, Math.floor(f)));
          setRot(-90 * Math.min(n - 1, Math.max(0, f - 0.35)));
          arcs.forEach((a, j) => (a.style.strokeDashoffset = String(1 - gsap.utils.clamp(0, 1, f - j))));
          steps.forEach((s, j) => s.style.setProperty('--f', String(gsap.utils.clamp(0, 1, f - j))));
        },
      });
      return () => {
        st.kill();
        els.classList.remove('is-pinned');
        wheel.style.rotate = '';
        orbs.forEach((o) => (o.style.rotate = ''));
        current = -1;
      };
    });
  }

  /* ---------------- Stacking project cards ---------------- */
  mm.add('(min-width: 900px) and (min-height: 760px)', () => {
    const cards = $$('[data-stack-card]');
    const tweens = cards.slice(0, -1).map((card, i) =>
      gsap.to(card, {
        scale: 0.94,
        filter: 'brightness(0.55)',
        ease: 'none',
        scrollTrigger: {
          trigger: cards[i + 1],
          start: 'top bottom',
          end: () => `top ${72 + 24 + (i + 1) * 16}px`,
          scrub: true,
        },
      }),
    );
    return () => tweens.forEach((t) => t.scrollTrigger?.kill());
  });

  /* ---------------- Footer wordmark rises in ---------------- */
  const word = $('[data-wordmark] span');
  if (word) {
    gsap.fromTo(
      word,
      { yPercent: 70 },
      {
        yPercent: 0,
        ease: 'none',
        scrollTrigger: { trigger: '[data-wordmark]', start: 'top bottom', end: 'bottom bottom', scrub: true },
      },
    );
  }

  /* ---------------- Magnetic buttons ---------------- */
  if (finePointer) {
    $$('[data-magnetic]').forEach((el) => {
      const inner = $('[data-magnetic-inner]', el);
      const strength = el.offsetWidth > 100 ? 0.4 : 0.25;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        gsap.to(el, { x: dx * strength, y: dy * strength, duration: 0.6, ease: 'power3.out' });
        if (inner) gsap.to(inner, { x: dx * 0.15, y: dy * 0.15, duration: 0.6, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () => {
        gsap.to([el, inner].filter(Boolean), { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.4)' });
      });
    });
  }

  /* ---------------- Cursor ---------------- */
  const ring = $('[data-cursor-ring]');
  if (ring && finePointer) {
    root.classList.add('has-cursor');
    const label = $('[data-cursor-label]', ring)!;
    const xTo = gsap.quickTo(ring, 'x', { duration: 0.45, ease: 'power3.out' });
    const yTo = gsap.quickTo(ring, 'y', { duration: 0.45, ease: 'power3.out' });
    addEventListener(
      'pointermove',
      (e) => {
        ring.classList.add('is-on');
        xTo(e.clientX);
        yTo(e.clientY);
      },
      { passive: true },
    );
    document.addEventListener('pointerleave', () => ring.classList.remove('is-on'));
    addEventListener('pointerdown', () => ring.classList.add('is-down'));
    addEventListener('pointerup', () => ring.classList.remove('is-down'));
    document.addEventListener('pointerover', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('a, button, [data-cursor], summary, input');
      const text = t?.dataset.cursor;
      ring.classList.toggle('is-link', !!t && !text);
      ring.classList.toggle('is-label', !!text);
      if (text) label.textContent = text;
    });
  }

  /* ---------------- Nav text scramble ---------------- */
  const glyphs = '01<>/{}*+=#';
  $$('[data-nav]').forEach((a) => {
    const original = a.textContent || '';
    let raf = 0;
    a.addEventListener('pointerenter', () => {
      cancelAnimationFrame(raf);
      const start = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - start) / 420);
        const shown = Math.floor(p * original.length);
        a.textContent = [...original]
          .map((c, i) => (i < shown || c === ' ' ? c : glyphs[Math.floor(Math.random() * glyphs.length)]))
          .join('');
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
  });

  // Fonts and images change layout: recalculate trigger positions once settled.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
}
