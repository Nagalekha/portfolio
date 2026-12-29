/**
 * Motion layer: smooth scroll, the hero entrance, the rotating headline,
 * split-text reveals, counters, stacking project cards, 3D tilt, magnetic
 * buttons and a playful cursor. Only loaded when motion is welcome.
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

/** Wrap each word in a mask; keeps inline elements intact, gradient text moves as one piece. */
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
        const gradient = child.matches('em, .elemental-text, .rainbow-text');
        if (gradient) {
          const o = mask(child);
          child.replaceWith(o);
          o.append(child);
          words.push(child);
        } else walk(child);
      }
    }
  };
  walk(el);
  return words;
}

export function initFx() {
  root.classList.add('has-fx');

  /* ---------------- Smooth scroll ---------------- */
  const lenis = new Lenis({ lerp: 0.11, anchors: { offset: -72 } });
  (window as any).__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  $$('dialog, [popover]').forEach((d) => d.setAttribute('data-lenis-prevent', ''));

  /* ---------------- Hero entrance ---------------- */
  const heroIn = $$('[data-hero-in]');
  const letters = $$('.hero .name .ch');
  gsap.set(heroIn, { opacity: 0, y: 40, scale: 0.98 });
  root.classList.remove('fx-pending');

  // "Assemble": cinematic letterbox bars part, then the name's letters fly in from all directions.
  const bars = ['top', 'bottom'].map((side) => {
    const b = document.createElement('div');
    b.className = `letterbox letterbox-${side}`;
    document.body.appendChild(b);
    return b;
  });
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.to(bars, { scaleY: 0, duration: 1.1, ease: 'expo.inOut', delay: 0.15, onComplete: () => bars.forEach((b) => b.remove()) }, 0);
  tl.to(heroIn, { opacity: 1, y: 0, scale: 1, duration: 1.1, stagger: 0.09 }, 0.35);
  if (letters.length) {
    tl.from(
      letters,
      {
        x: () => gsap.utils.random(-420, 420),
        y: () => gsap.utils.random(-260, 260),
        rotation: () => gsap.utils.random(-70, 70),
        scale: () => gsap.utils.random(0.2, 2.2),
        opacity: 0,
        duration: 1.5,
        stagger: { each: 0.035, from: 'random' },
      },
      0.4,
    );
    // A shockwave as the name locks in
    tl.add(() => document.documentElement.classList.add('assembled'), 1.55);
  }

  /* ---------------- Rotating headline ---------------- */
  const rot = $('[data-rotator]');
  const word = $('[data-rot-word]');
  if (rot && word) {
    const words: string[] = JSON.parse(rot.dataset.words || '[]');
    const pairs = [
      ['--pink', '--orange'],
      ['--blue', '--purple'],
      ['--mint', '--blue'],
      ['--orange', '--yellow'],
      ['--purple', '--pink'],
    ];
    let i = 0;
    const paint = (k: number) => {
      const [a, b] = pairs[k % pairs.length];
      rot.style.setProperty('--c1', `var(${a})`);
      rot.style.setProperty('--c2', `var(${b})`);
    };
    paint(0);
    const swap = () => {
      gsap.to(word, {
        yPercent: -110,
        rotateX: 70,
        opacity: 0,
        duration: 0.45,
        ease: 'power3.in',
        onComplete: () => {
          i = (i + 1) % words.length;
          word.textContent = words[i];
          paint(i);
          gsap.fromTo(
            word,
            { yPercent: 110, rotateX: -70, opacity: 0 },
            { yPercent: 0, rotateX: 0, opacity: 1, duration: 0.8, ease: 'back.out(1.8)' },
          );
        },
      });
    };
    let timer = window.setInterval(swap, 2600);
    document.addEventListener('visibilitychange', () => {
      clearInterval(timer);
      if (!document.hidden) timer = window.setInterval(swap, 2600);
    });
  }

  /* ---------------- Split headings ---------------- */
  $$('[data-split]').forEach((el) => {
    const words = splitWords(el);
    gsap.set(words, { yPercent: 115, rotate: 4 });
    ScrollTrigger.create({
      trigger: el,
      start: 'top 88%',
      once: true,
      onEnter: () => gsap.to(words, { yPercent: 0, rotate: 0, duration: 1.1, ease: 'expo.out', stagger: 0.05 }),
    });
  });

  /* ---------------- Sticker ribbon follows scroll speed ---------------- */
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
      x -= (0.7 + v * 0.3) * dir;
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
      start: 'top 92%',
      once: true,
      onEnter: () =>
        gsap.to(o, { v: n, duration: 2.2, ease: 'expo.out', onUpdate: () => (el.textContent = String(Math.round(o.v))) }),
    });
  });

  /* ---------------- Bento tiles pop in ---------------- */
  ScrollTrigger.batch('.bento > .tile', {
    start: 'top 90%',
    once: true,
    onEnter: (els) =>
      gsap.fromTo(
        els,
        { y: 60, scale: 0.92, rotate: () => gsap.utils.random(-4, 4) },
        { y: 0, scale: 1, rotate: 0, duration: 1, ease: 'back.out(1.4)', stagger: 0.08, clearProps: 'transform' },
      ),
  });

  const mm = gsap.matchMedia();

  /* ---------------- Stacking project cards ---------------- */
  mm.add('(min-width: 900px) and (min-height: 760px)', () => {
    const cards = $$('[data-stack-card]');
    const tweens = cards.slice(0, -1).map((card, i) =>
      gsap.to(card, {
        scale: 0.93,
        rotate: i % 2 ? 1.2 : -1.2,
        filter: 'brightness(0.7) saturate(0.8)',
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

  /* ---------------- Footer wordmark ---------------- */
  const mark = $('[data-wordmark] span');
  if (mark) {
    gsap.fromTo(
      mark,
      { yPercent: 70, scaleY: 0.6 },
      {
        yPercent: 0,
        scaleY: 1,
        ease: 'none',
        scrollTrigger: { trigger: '[data-wordmark]', start: 'top bottom', end: 'bottom bottom', scrub: true },
      },
    );
  }

  if (finePointer) {
    /* ---------------- 3D tilt ---------------- */
    $$('[data-tilt]').forEach((el) => {
      const max = el.offsetWidth > 500 ? 4 : 9;
      gsap.set(el, { transformPerspective: 900 });
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        gsap.to(el, { rotateY: px * max * 2, rotateX: -py * max * 2, duration: 0.5, ease: 'power3.out' });
        el.style.setProperty('--gx', `${(px + 0.5) * 100}%`);
        el.style.setProperty('--gy', `${(py + 0.5) * 100}%`);
      });
      el.addEventListener('pointerleave', () =>
        gsap.to(el, { rotateY: 0, rotateX: 0, duration: 0.9, ease: 'elastic.out(1, 0.5)' }),
      );
    });

    /* ---------------- Magnetic buttons ---------------- */
    $$('[data-magnetic]').forEach((el) => {
      const inner = $('[data-magnetic-inner]', el);
      const strength = el.offsetWidth > 100 ? 0.35 : 0.25;
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        gsap.to(el, { x: dx * strength, y: dy * strength, duration: 0.6, ease: 'power3.out' });
        if (inner) gsap.to(inner, { x: dx * 0.15, y: dy * 0.15, duration: 0.6, ease: 'power3.out' });
      });
      el.addEventListener('pointerleave', () =>
        gsap.to([el, inner].filter(Boolean), { x: 0, y: 0, duration: 1, ease: 'elastic.out(1, 0.4)' }),
      );
    });

    /* ---------------- Cursor ---------------- */
    const ring = $('[data-cursor-ring]');
    if (ring) {
      root.classList.add('has-cursor');
      const label = $('[data-cursor-label]', ring)!;
      const xTo = gsap.quickTo(ring, 'x', { duration: 0.35, ease: 'power3.out' });
      const yTo = gsap.quickTo(ring, 'y', { duration: 0.35, ease: 'power3.out' });
      let lx = 0;
      let ly = 0;
      addEventListener(
        'pointermove',
        (e) => {
          ring.classList.add('is-on');
          xTo(e.clientX);
          yTo(e.clientY);
          // Squash and stretch with speed.
          const v = Math.min(Math.hypot(e.clientX - lx, e.clientY - ly), 60);
          const ang = Math.atan2(e.clientY - ly, e.clientX - lx);
          if (!ring.classList.contains('is-label'))
            gsap.to(ring, { rotate: (ang * 180) / Math.PI, scaleX: 1 + v / 120, scaleY: 1 - v / 300, duration: 0.3 });
          lx = e.clientX;
          ly = e.clientY;
        },
        { passive: true },
      );
      document.addEventListener('pointerleave', () => ring.classList.remove('is-on'));
      addEventListener('pointerdown', () => ring.classList.add('is-down'));
      addEventListener('pointerup', () => ring.classList.remove('is-down'));
      document.addEventListener('pointerover', (e) => {
        const t = (e.target as HTMLElement).closest<HTMLElement>('a, button, [data-cursor], summary, input, .is-grab');
        const text = t?.dataset.cursor;
        ring.classList.toggle('is-link', !!t && !text);
        ring.classList.toggle('is-label', !!text);
        if (text) label.textContent = text;
      });
    }
  }

  // Fonts and images change layout: recalculate trigger positions once settled.
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());
}
