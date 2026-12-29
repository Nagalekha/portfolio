/**
 * Incident Response: a small arcade shooter. You're the hero defending HQ
 * from waves of bugs, alerts, legacy monoliths and the occasional P1 outage.
 * Gold intel files reveal facts about me and fill the dossier.
 * Canvas 2D, no dependencies. Lazy-loaded when the section comes into view.
 */

type Intel = { tag: string; title: string; text: string };
type Hooks = {
  unlock: (id: string) => void;
  pow: (x: number, y: number, word?: string) => void;
  burstAt: (x: number, y: number, colour?: string) => void;
};

type Kind = 'bug' | 'alert' | 'monolith' | 'boss';
type Enemy = {
  kind: Kind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  hp: number;
  max: number;
  t: number;
  fire: number;
  carrier: boolean;
  flash: number;
  phase: number;
  diving?: boolean;
};
type Shot = { x: number; y: number; vx: number; vy: number; r: number };
type Pickup = { kind: 'intel' | 'rapid' | 'spread' | 'shield' | 'heal'; x: number; y: number; vy: number; t: number };
type Particle = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; colour: string; ring?: boolean };
type Floater = { x: number; y: number; text: string; life: number; colour: string; big?: boolean };

const W = 600;
const KEY_BEST = 'ir-best';
const KEY_INTEL = 'ir-intel';
const WAVES = [
  'Monday morning bugs',
  'Alert storm',
  'Legacy code awakens',
  'P1 outage',
  'Deploy freeze',
  'Flaky tests everywhere',
  'Memory leak',
  'P1 outage, again',
  'Friday 5 pm release',
  'Pager at 3 am',
  'The monolith strikes back',
  'Total outage',
];

const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const load = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
};
const save = (k: string, v: unknown) => {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {}
};

export function startGame(root: HTMLElement, hooks: Hooks, reduceMotion: boolean) {
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const canvas = $<HTMLCanvasElement>('[data-g-canvas]');
  const ctx = canvas.getContext('2d')!;
  const screen = $('[data-g-screen]');
  const ui = {
    start: $('[data-g-start]'),
    over: $('[data-g-over]'),
    pause: $('[data-g-pause]'),
    hud: $('[data-g-hud]'),
    score: $('[data-g-score]'),
    wave: $('[data-g-wave]'),
    lives: $('[data-g-lives]'),
    combo: $('[data-g-combo]'),
    meter: $('[data-g-meter]'),
    banner: $('[data-g-banner]'),
    intel: $('[data-g-intel]'),
    special: $('[data-g-special]'),
    best: root.querySelectorAll<HTMLElement>('[data-g-best]'),
    found: root.querySelectorAll<HTMLElement>('[data-g-found]'),
    final: $('[data-g-final]'),
    finalWave: $('[data-g-final-wave]'),
    newBest: $('[data-g-newbest]'),
  };
  const intel: Intel[] = JSON.parse(root.dataset.intel || '[]');
  let found = new Set<number>(load<number[]>(KEY_INTEL, []));
  let best = load<number>(KEY_BEST, 0);

  /* ---------- Colours ---------- */
  let C = { red: '', gold: '', holo: '', fg: '', bg: '', muted: '', green: '' };
  const readColours = () => {
    C = {
      red: css('--red') || '#ff3346',
      gold: css('--gold') || '#ffbe1f',
      holo: css('--holo') || '#38c8ff',
      fg: css('--fg') || '#fff',
      bg: css('--bg-sunken') || '#05070d',
      muted: css('--muted') || '#7a849e',
      green: css('--green') || '#34d399',
    };
    skyline = null;
  };

  /* ---------- Size ---------- */
  let H = 450;
  let scale = 1;
  let dpr = 1;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    dpr = Math.min(devicePixelRatio || 1, 2);
    scale = r.width / W;
    H = r.height / scale;
    canvas.width = Math.round(r.width * dpr);
    canvas.height = Math.round(r.height * dpr);
    skyline = null;
    if (state !== 'playing') draw();
  };

  /* ---------- State ---------- */
  type State = 'idle' | 'playing' | 'paused' | 'over';
  let state: State = 'idle';
  const P = { x: W / 2, y: 0, tx: W / 2, ty: 0, r: 15, inv: 0, shield: 0, rapid: 0, spread: 0, fire: 0, tilt: 0 };
  let lives = 3;
  let score = 0;
  let shownScore = 0;
  let combo = 1;
  let comboT = 0;
  let meter = 0;
  let wave = 0;
  let spawnQueue: { kind: Kind; at: number; carrier: boolean }[] = [];
  let waveT = 0;
  let waveDone = false;
  let enemies: Enemy[] = [];
  let shots: Shot[] = [];
  let ebullets: Shot[] = [];
  let pickups: Pickup[] = [];
  let parts: Particle[] = [];
  let floats: Floater[] = [];
  let rings: { x: number; y: number; r: number; max: number; life: number }[] = [];
  let shake = 0;
  let slow = 0;
  let time = 0;
  let kills = 0;
  const keys = new Set<string>();
  let pointerActive = false;

  const stars = Array.from({ length: 90 }, () => ({ x: Math.random() * W, y: Math.random() * 1200, z: Math.random() * 0.8 + 0.2 }));
  let skyline: HTMLCanvasElement | null = null;

  /* ---------- Helpers ---------- */
  const toClient = (x: number, y: number) => {
    const r = canvas.getBoundingClientRect();
    return [r.left + x * scale, r.top + y * scale] as const;
  };
  const burst = (x: number, y: number, colour: string, n = 14, speed = 160, size = 3) => {
    const count = reduceMotion ? Math.ceil(n / 2) : n;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = rand(0.3, 1) * speed;
      parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.35, 0.8), max: 0.8, size: rand(1, size), colour });
    }
  };
  const float = (x: number, y: number, text: string, colour: string, big = false) => floats.push({ x, y, text, life: big ? 1.4 : 0.9, colour, big });
  const addShake = (n: number) => {
    if (!reduceMotion) shake = Math.max(shake, n);
  };

  /* ---------- Waves ---------- */
  function nextWave() {
    wave++;
    waveT = 0;
    waveDone = false;
    const boss = wave % 4 === 0;
    spawnQueue = [];
    if (boss) {
      spawnQueue.push({ kind: 'boss', at: 1.6, carrier: true });
      for (let i = 0; i < 4 + wave; i++) spawnQueue.push({ kind: 'bug', at: 3 + i * 1.4, carrier: false });
    } else {
      const n = 9 + wave * 3;
      const gap = Math.max(0.32, 1.05 - wave * 0.07);
      const carrierAt = Math.floor(n * rand(0.35, 0.75));
      for (let i = 0; i < n; i++) {
        let kind: Kind = 'bug';
        const roll = Math.random();
        if (wave >= 2 && roll < 0.22 + wave * 0.02) kind = 'alert';
        if (wave >= 3 && roll > 0.88 - wave * 0.01) kind = 'monolith';
        spawnQueue.push({ kind, at: 1.6 + i * gap + rand(-0.15, 0.15), carrier: i === carrierAt });
      }
    }
    ui.banner.innerHTML = `<span class="b-wave">Wave ${wave}</span><span class="b-name">${WAVES[(wave - 1) % WAVES.length]}</span>`;
    ui.banner.classList.remove('show');
    void ui.banner.offsetWidth;
    ui.banner.classList.add('show');
    ui.wave.textContent = String(wave);
  }

  function spawn(kind: Kind, carrier: boolean) {
    const sp = 1 + wave * 0.06;
    const e: Enemy = { kind, x: rand(40, W - 40), y: -30, vx: 0, vy: 0, r: 13, hp: 1, max: 1, t: 0, fire: rand(1, 2.5), carrier, flash: 0, phase: Math.random() * 6 };
    if (kind === 'bug') {
      e.vy = rand(55, 85) * sp;
      e.r = 13;
      e.hp = e.max = wave > 5 ? 2 : 1;
    } else if (kind === 'alert') {
      e.vy = 70 * sp;
      e.r = 14;
    } else if (kind === 'monolith') {
      e.vy = 28 * sp;
      e.r = 24;
      e.hp = e.max = 6 + wave;
    } else {
      e.x = W / 2;
      e.y = -80;
      e.vy = 60;
      e.r = 58;
      e.hp = e.max = 70 + wave * 14;
      e.fire = 1.5;
    }
    if (carrier) e.hp = e.max = Math.max(e.hp, 2);
    enemies.push(e);
  }

  /* ---------- Game flow ---------- */
  function reset() {
    lives = 3;
    score = shownScore = 0;
    combo = 1;
    comboT = 0;
    meter = 0;
    wave = 0;
    kills = 0;
    enemies = [];
    shots = [];
    ebullets = [];
    pickups = [];
    parts = [];
    floats = [];
    rings = [];
    Object.assign(P, { x: W / 2, y: H - 70, tx: W / 2, ty: H - 70, inv: 1.5, shield: 0, rapid: 0, spread: 0, fire: 0 });
    updateHud();
  }

  function start() {
    readColours();
    resize();
    reset();
    state = 'playing';
    ui.start.hidden = true;
    ui.over.hidden = true;
    ui.pause.hidden = true;
    ui.hud.hidden = false;
    screen.classList.add('is-playing');
    canvas.focus({ preventScroll: true });
    // Bring the whole screen into view
    const r = screen.getBoundingClientRect();
    const target = scrollY + r.top - Math.max(16, (innerHeight - r.height) / 2);
    const lenis = (window as any).__lenis;
    if (Math.abs(r.top - (innerHeight - r.height) / 2) > 24) lenis ? lenis.scrollTo(target, { duration: 0.8 }) : scrollTo({ top: target, behavior: 'smooth' });
    nextWave();
    last = performance.now();
    loop();
  }

  function pause() {
    if (state !== 'playing') return;
    state = 'paused';
    ui.pause.hidden = false;
    screen.classList.remove('is-playing');
  }
  function resume() {
    if (state !== 'paused') return;
    state = 'playing';
    ui.pause.hidden = true;
    screen.classList.add('is-playing');
    last = performance.now();
    loop();
  }

  function gameOver() {
    state = 'over';
    screen.classList.remove('is-playing');
    const isBest = score > best;
    if (isBest) {
      best = score;
      save(KEY_BEST, best);
    }
    ui.final.textContent = score.toLocaleString();
    ui.finalWave.textContent = String(wave);
    ui.newBest.hidden = !isBest || score === 0;
    renderBest();
    ui.hud.hidden = true;
    setTimeout(() => (ui.over.hidden = false), 700);
  }

  /* ---------- Intel ---------- */
  let intelTimer = 0;
  function collectIntel(x: number, y: number) {
    const missing = intel.map((_, i) => i).filter((i) => !found.has(i));
    const pool = missing.length ? missing : intel.map((_, i) => i);
    const i = pool[Math.floor(Math.random() * pool.length)];
    const isNew = !found.has(i);
    found.add(i);
    save(KEY_INTEL, [...found]);
    const f = intel[i];
    ui.intel.innerHTML = `<p class="i-top"><span>${isNew ? 'Intel recovered' : 'Intel recap'}</span><span>${found.size}/${intel.length}</span></p><p class="i-tag">${f.tag}</p><p class="i-title">${f.title}</p><p class="i-text">${f.text}</p>`;
    ui.intel.classList.remove('show');
    void ui.intel.offsetWidth;
    ui.intel.classList.add('show');
    clearTimeout(intelTimer);
    intelTimer = window.setTimeout(() => ui.intel.classList.remove('show'), 5200);
    slow = 0.9;
    score += 250 * combo;
    float(x, y, `+${250 * combo} INTEL`, C.gold, true);
    renderDossier(isNew ? i : -1);
    if (found.size >= intel.length) hooks.unlock('intel');
  }

  function renderDossier(justIndex = -1) {
    root.querySelectorAll<HTMLElement>('[data-g-slot]').forEach((el) => {
      const i = Number(el.dataset.gSlot);
      const on = found.has(i);
      el.classList.toggle('is-on', on);
      const t = el.querySelector('.d-title')!;
      const x = el.querySelector('.d-text')!;
      t.textContent = on ? intel[i].title : 'Classified';
      x.textContent = on ? intel[i].text : 'Find this file in the game to unlock it.';
      if (i === justIndex) {
        el.classList.remove('just');
        void el.offsetWidth;
        el.classList.add('just');
      }
    });
    ui.found.forEach((el) => (el.textContent = `${found.size}/${intel.length}`));
    root.querySelector<HTMLElement>('[data-g-dbar]')?.style.setProperty('--p', String(found.size / intel.length));
  }
  function renderBest() {
    ui.best.forEach((el) => (el.textContent = best.toLocaleString()));
  }

  /* ---------- Combat ---------- */
  function fire() {
    const rate = P.rapid > 0 ? 0.075 : 0.15;
    if (P.fire > 0) return;
    P.fire = rate;
    const sp = -620;
    shots.push({ x: P.x - 6, y: P.y - 10, vx: 0, vy: sp, r: 3 });
    shots.push({ x: P.x + 6, y: P.y - 10, vx: 0, vy: sp, r: 3 });
    if (P.spread > 0) {
      shots.push({ x: P.x, y: P.y - 12, vx: -170, vy: sp * 0.95, r: 3 });
      shots.push({ x: P.x, y: P.y - 12, vx: 170, vy: sp * 0.95, r: 3 });
    }
  }

  function special() {
    if (state !== 'playing' || meter < 100) return;
    meter = 0;
    rings.push({ x: P.x, y: P.y, r: 10, max: Math.hypot(W, H), life: 0.8 });
    addShake(14);
    ebullets = [];
    enemies.forEach((e) => {
      if (e.kind === 'boss') hurt(e, 25);
      else hurt(e, 999);
    });
    const [cx, cy] = toClient(P.x, P.y - 40);
    hooks.pow(cx, cy, 'SMASH!');
    updateHud();
  }

  function hurt(e: Enemy, dmg: number) {
    e.hp -= dmg;
    e.flash = 0.08;
    if (e.hp > 0) return;
    kill(e);
  }

  function kill(e: Enemy) {
    e.hp = -999;
    kills++;
    const pts = e.kind === 'bug' ? 100 : e.kind === 'alert' ? 150 : e.kind === 'monolith' ? 400 : 5000;
    combo = comboT > 0 ? Math.min(8, combo + 1) : 1;
    comboT = 1.6;
    const gained = pts * combo;
    score += gained;
    meter = Math.min(100, meter + (e.kind === 'boss' ? 100 : e.kind === 'monolith' ? 20 : 7));
    const colour = e.kind === 'bug' ? C.green : e.kind === 'alert' ? C.red : C.gold;
    burst(e.x, e.y, colour, e.kind === 'boss' ? 80 : e.kind === 'monolith' ? 30 : 14, e.kind === 'boss' ? 380 : 180, e.kind === 'boss' ? 6 : 3);
    burst(e.x, e.y, C.fg, 6, 120, 2);
    rings.push({ x: e.x, y: e.y, r: 4, max: e.r * 2.6, life: 0.4 });
    float(e.x, e.y - 10, `+${gained}`, combo > 1 ? C.gold : C.fg);
    if (e.kind === 'boss') {
      addShake(22);
      slow = 1.2;
      const [cx, cy] = toClient(e.x, e.y);
      hooks.pow(cx, cy, 'KA-BOOM!');
      hooks.burstAt(cx, cy, C.gold);
      if (lives < 5) {
        lives++;
        float(e.x, e.y + 40, '+1 LIFE', C.green, true);
      }
    } else if (e.kind === 'monolith') {
      addShake(8);
      const [cx, cy] = toClient(e.x, e.y);
      if (Math.random() < 0.5) hooks.pow(cx, cy);
    } else {
      addShake(2);
    }
    if (e.carrier) pickups.push({ kind: 'intel', x: e.x, y: e.y, vy: 60, t: 0 });
    else if (Math.random() < (e.kind === 'monolith' ? 0.6 : 0.06)) {
      const kinds: Pickup['kind'][] = ['rapid', 'spread', 'shield', lives < 3 ? 'heal' : 'rapid'];
      pickups.push({ kind: kinds[Math.floor(Math.random() * kinds.length)], x: e.x, y: e.y, vy: 70, t: 0 });
    }
    if (combo >= 5 && combo % 5 === 0) {
      const [cx, cy] = toClient(e.x, e.y);
      hooks.pow(cx, cy, `${combo}x COMBO!`);
    }
    if (score >= 5000) hooks.unlock('gamer');
  }

  function hitPlayer() {
    if (P.inv > 0) return;
    if (P.shield > 0) {
      P.shield = 0;
      P.inv = 0.8;
      rings.push({ x: P.x, y: P.y, r: 10, max: 60, life: 0.4 });
      float(P.x, P.y - 30, 'SHIELD DOWN', C.holo);
      return;
    }
    lives--;
    P.inv = 2;
    combo = 1;
    addShake(16);
    burst(P.x, P.y, C.red, 30, 220, 4);
    float(P.x, P.y - 30, lives > 0 ? 'OUCH' : 'K.O.', C.red, true);
    updateHud();
    if (lives <= 0) gameOver();
  }

  /* ---------- Update ---------- */
  function update(dt: number) {
    time += dt;
    waveT += dt;
    P.fire -= dt;
    P.inv = Math.max(0, P.inv - dt);
    P.rapid = Math.max(0, P.rapid - dt);
    P.spread = Math.max(0, P.spread - dt);
    comboT = Math.max(0, comboT - dt);
    if (comboT === 0) combo = 1;

    // Movement: keyboard or pointer
    const kx = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
    const ky = (keys.has('arrowdown') || keys.has('s') ? 1 : 0) - (keys.has('arrowup') || keys.has('w') ? 1 : 0);
    if (kx || ky) {
      pointerActive = false;
      P.tx = P.x + kx * 360 * dt * 4;
      P.ty = P.y + ky * 360 * dt * 4;
    }
    P.tx = clamp(P.tx, 20, W - 20);
    P.ty = clamp(P.ty, H * 0.35, H - 30);
    const ox = P.x;
    P.x += (P.tx - P.x) * Math.min(1, dt * 14);
    P.y += (P.ty - P.y) * Math.min(1, dt * 14);
    P.tilt += ((P.x - ox) / Math.max(dt, 0.001) / 900 - P.tilt) * 0.2;
    fire();

    // Spawning
    while (spawnQueue.length && spawnQueue[0].at <= waveT) {
      const s = spawnQueue.shift()!;
      spawn(s.kind, s.carrier);
    }
    if (!spawnQueue.length && !enemies.length && !waveDone) {
      waveDone = true;
      if (wave > 0) {
        const bonus = wave * 500;
        score += bonus;
        float(W / 2, H / 2, `WAVE CLEAR +${bonus}`, C.gold, true);
      }
      setTimeout(() => state === 'playing' && nextWave(), 1600);
    }

    // Shots
    for (const s of shots) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    shots = shots.filter((s) => s.y > -20 && s.x > -20 && s.x < W + 20);

    // Enemies
    for (const e of enemies) {
      e.t += dt;
      e.flash = Math.max(0, e.flash - dt);
      if (e.kind === 'bug') {
        e.x += Math.sin(e.t * 2.4 + e.phase) * 70 * dt;
        e.y += e.vy * dt;
      } else if (e.kind === 'alert') {
        if (!e.diving && e.y > H * 0.18 + (e.phase % 1) * 60) {
          e.diving = true;
          const a = Math.atan2(P.y - e.y, P.x - e.x);
          const sp = 230 + wave * 10;
          e.vx = Math.cos(a) * sp;
          e.vy = Math.sin(a) * sp;
        }
        e.x += e.vx * dt;
        e.y += e.vy * dt;
      } else if (e.kind === 'monolith') {
        e.y += e.vy * dt;
        e.x += Math.sin(e.t * 0.8 + e.phase) * 25 * dt;
        e.fire -= dt;
        if (e.fire <= 0 && e.y > 0) {
          e.fire = Math.max(1.1, 2.4 - wave * 0.08);
          const a = Math.atan2(P.y - e.y, P.x - e.x);
          ebullets.push({ x: e.x, y: e.y + 10, vx: Math.cos(a) * 170, vy: Math.sin(a) * 170, r: 5 });
        }
      } else {
        // Boss: drop in, then sweep and fire patterns
        if (e.y < 90) e.y += e.vy * dt;
        else {
          e.x = W / 2 + Math.sin(e.t * 0.6) * (W / 2 - 80);
          e.fire -= dt;
          if (e.fire <= 0) {
            const enraged = e.hp < e.max * 0.4;
            const pattern = Math.floor(e.t / 3) % 3;
            if (pattern === 0) {
              const n = enraged ? 18 : 12;
              for (let i = 0; i < n; i++) {
                const a = (i / n) * Math.PI * 2 + e.t;
                ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, r: 5 });
              }
              e.fire = enraged ? 1.1 : 1.6;
            } else if (pattern === 1) {
              const a = Math.atan2(P.y - e.y, P.x - e.x);
              for (let i = -2; i <= 2; i++) ebullets.push({ x: e.x, y: e.y + 30, vx: Math.cos(a + i * 0.16) * 210, vy: Math.sin(a + i * 0.16) * 210, r: 5 });
              e.fire = enraged ? 0.7 : 1.1;
            } else {
              for (let i = 0; i < 3; i++) ebullets.push({ x: e.x + (i - 1) * 40, y: e.y + 40, vx: 0, vy: 260, r: 6 });
              e.fire = enraged ? 0.35 : 0.55;
            }
          }
        }
      }
      // Collide with player shots
      for (const s of shots) {
        if (s.y < -10) continue;
        if ((s.x - e.x) ** 2 + (s.y - e.y) ** 2 < (e.r + s.r) ** 2) {
          s.y = -999;
          parts.push({ x: s.x, y: e.y + e.r * 0.6, vx: rand(-60, 60), vy: rand(-120, -40), life: 0.25, max: 0.25, size: 2, colour: C.holo });
          hurt(e, 1);
          if (e.hp <= -999) break;
        }
      }
      // Collide with player
      if (e.hp > 0 && (P.x - e.x) ** 2 + (P.y - e.y) ** 2 < (e.r + P.r - 4) ** 2) {
        if (e.kind !== 'boss') kill(e);
        hitPlayer();
      }
    }
    // Enemies that slip past hit HQ: lose combo and a little score
    for (const e of enemies) {
      if (e.hp > 0 && (e.y > H + 40 || e.x < -60 || e.x > W + 60)) {
        e.hp = -1;
        if (e.y > H + 40) {
          combo = 1;
          float(e.x < 40 ? 40 : e.x > W - 40 ? W - 40 : e.x, H - 30, 'MISSED', C.muted);
        }
      }
    }
    enemies = enemies.filter((e) => e.hp > 0);

    // Enemy bullets
    for (const b of ebullets) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if ((b.x - P.x) ** 2 + (b.y - P.y) ** 2 < (b.r + P.r - 5) ** 2) {
        b.y = 9999;
        hitPlayer();
      }
    }
    ebullets = ebullets.filter((b) => b.y < H + 20 && b.y > -40 && b.x > -20 && b.x < W + 20);

    // Pickups
    for (const p of pickups) {
      p.t += dt;
      p.y += p.vy * dt;
      // Gentle magnet so they're easy to grab
      const d = Math.hypot(P.x - p.x, P.y - p.y);
      if (d < 110) {
        p.x += ((P.x - p.x) / d) * 220 * dt;
        p.y += ((P.y - p.y) / d) * 220 * dt;
      }
      if (d < P.r + 16) {
        p.y = 9999;
        if (p.kind === 'intel') collectIntel(P.x, P.y - 30);
        else {
          const label = { rapid: 'RAPID FIRE', spread: 'SPREAD SHOT', shield: 'SHIELD', heal: '+1 LIFE' }[p.kind];
          if (p.kind === 'rapid') P.rapid = 8;
          if (p.kind === 'spread') P.spread = 8;
          if (p.kind === 'shield') P.shield = 1;
          if (p.kind === 'heal') lives = Math.min(5, lives + 1);
          float(P.x, P.y - 30, label, p.kind === 'heal' ? C.green : C.holo, true);
          burst(P.x, P.y, C.holo, 12, 140, 3);
        }
      }
    }
    pickups = pickups.filter((p) => p.y < H + 30);

    // Effects
    for (const p of parts) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
    }
    parts = parts.filter((p) => p.life > 0);
    if (parts.length > 600) parts.splice(0, parts.length - 600);
    for (const f of floats) {
      f.y -= 40 * dt;
      f.life -= dt;
    }
    floats = floats.filter((f) => f.life > 0);
    for (const r of rings) {
      r.life -= dt;
      r.r += (r.max - r.r) * Math.min(1, dt * 7);
    }
    rings = rings.filter((r) => r.life > 0);
    shake = Math.max(0, shake - dt * 40);
    for (const s of stars) {
      s.y += (30 + 90 * s.z) * dt;
      if (s.y > H) {
        s.y -= H + 10;
        s.x = Math.random() * W;
      }
    }
  }

  /* ---------- Drawing ---------- */
  function buildSkyline() {
    const c = document.createElement('canvas');
    c.width = Math.round(W * scale * dpr);
    c.height = Math.round(90 * scale * dpr);
    const g = c.getContext('2d')!;
    g.scale(scale * dpr, scale * dpr);
    let x = 0;
    g.fillStyle = 'rgba(0,0,0,0.55)';
    const blds: [number, number, number][] = [];
    while (x < W) {
      const w = rand(18, 46);
      const h = rand(20, 80);
      blds.push([x, w, h]);
      x += w + rand(0, 4);
    }
    blds.forEach(([bx, bw, bh]) => {
      g.fillStyle = '#04060c';
      g.fillRect(bx, 90 - bh, bw, bh);
      g.fillStyle = 'rgba(255, 190, 31, 0.35)';
      for (let wy = 90 - bh + 6; wy < 86; wy += 7)
        for (let wx = bx + 4; wx < bx + bw - 4; wx += 6) if (Math.random() < 0.3) g.fillRect(wx, wy, 2, 3);
    });
    // HQ tower in the middle
    g.fillStyle = '#04060c';
    g.fillRect(W / 2 - 16, 4, 32, 86);
    g.fillRect(W / 2 - 26, 40, 52, 50);
    g.fillStyle = C.holo;
    g.globalAlpha = 0.8;
    g.fillRect(W / 2 - 2, 0, 4, 10);
    g.globalAlpha = 1;
    skyline = c;
  }

  function hexPath(x: number, y: number, r: number) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  function drawPlayer() {
    if (P.inv > 0 && Math.floor(time * 16) % 2 === 0 && state === 'playing') return;
    ctx.save();
    ctx.translate(P.x, P.y);
    ctx.rotate(clamp(P.tilt, -0.35, 0.35));
    // Thrusters
    const fl = 10 + Math.sin(time * 40) * 3;
    const grad = ctx.createLinearGradient(0, 10, 0, 10 + fl * 2);
    grad.addColorStop(0, C.holo);
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-7, 10);
    ctx.lineTo(-3, 12 + fl * 2);
    ctx.lineTo(0, 10);
    ctx.lineTo(3, 12 + fl * 2);
    ctx.lineTo(7, 10);
    ctx.fill();
    // Wings
    ctx.fillStyle = C.gold;
    ctx.beginPath();
    ctx.moveTo(-26, 10);
    ctx.lineTo(-8, -4);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.moveTo(26, 10);
    ctx.lineTo(8, -4);
    ctx.lineTo(8, 8);
    ctx.closePath();
    ctx.fill();
    // Body: hex badge
    hexPath(0, 0, 16);
    ctx.fillStyle = C.gold;
    ctx.fill();
    hexPath(0, 0, 12);
    ctx.fillStyle = C.red;
    ctx.fill();
    // Core
    ctx.shadowColor = C.holo;
    ctx.shadowBlur = 16;
    ctx.fillStyle = '#e8fbff';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    if (P.shield > 0) {
      ctx.strokeStyle = C.holo;
      ctx.globalAlpha = 0.6 + Math.sin(time * 6) * 0.2;
      ctx.lineWidth = 2;
      hexPath(0, 0, 28);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function drawEnemy(e: Enemy) {
    ctx.save();
    ctx.translate(e.x, e.y);
    const flash = e.flash > 0;
    if (e.carrier) {
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.5 + Math.sin(time * 8) * 0.3;
      ctx.beginPath();
      ctx.arc(0, 0, e.r + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (e.kind === 'bug') {
      ctx.rotate(Math.sin(e.t * 2.4 + e.phase) * 0.3);
      ctx.strokeStyle = flash ? '#fff' : C.green;
      ctx.lineWidth = 2;
      const leg = Math.sin(e.t * 18) * 3;
      for (const s of [-1, 1]) {
        for (let i = -1; i <= 1; i++) {
          ctx.beginPath();
          ctx.moveTo(s * 6, i * 5);
          ctx.lineTo(s * 15, i * 6 + (i === 0 ? leg : -leg));
          ctx.stroke();
        }
      }
      ctx.fillStyle = flash ? '#fff' : '#0c2a20';
      ctx.beginPath();
      ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(0, 12);
      ctx.stroke();
      ctx.fillStyle = C.red;
      ctx.beginPath();
      ctx.arc(-3.5, 8, 2, 0, Math.PI * 2);
      ctx.arc(3.5, 8, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'alert') {
      if (e.diving) ctx.rotate(Math.atan2(e.vy, e.vx) - Math.PI / 2);
      ctx.fillStyle = flash ? '#fff' : C.red;
      ctx.shadowColor = C.red;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(0, 16);
      ctx.lineTo(-14, -10);
      ctx.lineTo(14, -10);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff';
      ctx.font = `bold 14px ${css('--font-display') || 'sans-serif'}`;
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, 3);
    } else if (e.kind === 'monolith') {
      ctx.fillStyle = flash ? '#fff' : '#1b2336';
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2;
      ctx.fillRect(-22, -26, 44, 52);
      ctx.strokeRect(-22, -26, 44, 52);
      ctx.fillStyle = C.gold;
      ctx.font = `10px ${css('--font-mono') || 'monospace'}`;
      ctx.textAlign = 'center';
      ctx.fillText('LEGACY', 0, -10);
      ctx.fillText('v0.1', 0, 2);
      ctx.fillStyle = C.red;
      ctx.fillRect(-14, 12, 28 * (e.hp / e.max), 4);
    } else {
      // Boss: a glitching server core
      const g = Math.sin(time * 30) > 0.92 ? rand(-4, 4) : 0;
      ctx.translate(g, 0);
      ctx.shadowColor = C.red;
      ctx.shadowBlur = 30;
      hexPath(0, 0, e.r);
      ctx.fillStyle = flash ? '#fff' : '#1a0a10';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 4;
      ctx.strokeStyle = C.red;
      ctx.stroke();
      hexPath(0, 0, e.r - 14);
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 2;
      ctx.stroke();
      // Eye
      const a = Math.atan2(P.y - e.y, P.x - e.x);
      ctx.fillStyle = C.red;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 10, Math.sin(a) * 10, 12 + Math.sin(time * 6) * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 13, Math.sin(a) * 13, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.fg;
      ctx.font = `16px ${css('--font-display') || 'sans-serif'}`;
      ctx.textAlign = 'center';
      ctx.fillText('P1 OUTAGE', 0, e.r + 20);
    }
    ctx.restore();
  }

  function drawPickup(p: Pickup) {
    ctx.save();
    ctx.translate(p.x, p.y + Math.sin(p.t * 5) * 3);
    if (p.kind === 'intel') {
      ctx.rotate(Math.sin(p.t * 3) * 0.15);
      ctx.shadowColor = C.gold;
      ctx.shadowBlur = 18;
      ctx.fillStyle = C.gold;
      ctx.beginPath();
      ctx.moveTo(-13, -9);
      ctx.lineTo(-4, -9);
      ctx.lineTo(-1, -12);
      ctx.lineTo(13, -12);
      ctx.lineTo(13, 10);
      ctx.lineTo(-13, 10);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#12141c';
      ctx.font = `bold 8px ${css('--font-mono') || 'monospace'}`;
      ctx.textAlign = 'center';
      ctx.fillText('INTEL', 0, 3);
    } else {
      const label = { rapid: 'R', spread: 'M', shield: 'S', heal: '+' }[p.kind];
      ctx.strokeStyle = p.kind === 'heal' ? C.green : C.holo;
      ctx.fillStyle = 'rgba(5,7,13,0.8)';
      ctx.lineWidth = 2;
      hexPath(0, 0, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      ctx.font = `14px ${css('--font-display') || 'sans-serif'}`;
      ctx.textAlign = 'center';
      ctx.fillText(label, 0, 5);
    }
    ctx.restore();
  }

  function draw() {
    if (!canvas.width) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sx = shake ? rand(-shake, shake) * 0.4 : 0;
    const sy = shake ? rand(-shake, shake) * 0.4 : 0;
    ctx.setTransform(scale * dpr, 0, 0, scale * dpr, sx * scale * dpr, sy * scale * dpr);

    // Space background
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#02030a');
    bg.addColorStop(0.7, '#0a1030');
    bg.addColorStop(1, '#1a0f2e');
    ctx.fillStyle = bg;
    ctx.fillRect(-20, -20, W + 40, H + 40);
    for (const s of stars) {
      ctx.globalAlpha = 0.3 + s.z * 0.7;
      ctx.fillStyle = s.z > 0.85 ? C.holo : '#fff';
      ctx.fillRect(s.x, s.y % H, s.z * 2, s.z * 2 + (state === 'playing' ? s.z * 4 : 0));
    }
    ctx.globalAlpha = 1;
    // Perspective grid
    ctx.strokeStyle = C.holo;
    ctx.globalAlpha = 0.08;
    ctx.lineWidth = 1;
    const off = (time * 40) % 30;
    for (let y = H * 0.55 + off; y < H; y += 30) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    for (let i = -10; i <= 10; i++) {
      ctx.beginPath();
      ctx.moveTo(W / 2 + i * 30, H * 0.55);
      ctx.lineTo(W / 2 + i * 120, H);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (!skyline) buildSkyline();
    ctx.drawImage(skyline!, 0, H - 90, W, 90);

    for (const p of pickups) drawPickup(p);
    for (const e of enemies) drawEnemy(e);

    // Player shots
    ctx.fillStyle = '#e8fbff';
    ctx.shadowColor = C.holo;
    ctx.shadowBlur = 10;
    for (const s of shots) ctx.fillRect(s.x - 1.5, s.y - 9, 3, 14);
    ctx.shadowBlur = 0;
    // Enemy bullets
    for (const b of ebullets) {
      ctx.fillStyle = C.red;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd0d5';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }

    if (state !== 'idle') drawPlayer();

    for (const r of rings) {
      ctx.strokeStyle = C.holo;
      ctx.globalAlpha = Math.max(0, r.life * 1.6);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const p of parts) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.colour;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const f of floats) {
      ctx.globalAlpha = Math.min(1, f.life * 2);
      ctx.font = `${f.big ? 22 : 15}px ${css('--font-display') || 'sans-serif'}`;
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.colour;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;

    // Boss health bar
    const boss = enemies.find((e) => e.kind === 'boss');
    if (boss) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(W * 0.2, 14, W * 0.6, 8);
      ctx.fillStyle = C.red;
      ctx.fillRect(W * 0.2, 14, W * 0.6 * Math.max(0, boss.hp / boss.max), 8);
      ctx.strokeStyle = C.gold;
      ctx.lineWidth = 1;
      ctx.strokeRect(W * 0.2, 14, W * 0.6, 8);
    }
    // Slow-mo vignette when intel is grabbed
    if (slow > 0) {
      ctx.fillStyle = C.gold;
      ctx.globalAlpha = Math.min(0.12, slow * 0.12);
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = 1;
    }
  }

  /* ---------- HUD ---------- */
  function updateHud() {
    ui.lives.innerHTML = Array.from({ length: Math.max(lives, 0) }, () => '<i></i>').join('');
    ui.meter.style.setProperty('--p', String(meter / 100));
    ui.special.classList.toggle('ready', meter >= 100);
    root.classList.toggle('special-ready', meter >= 100);
  }

  /* ---------- Loop ---------- */
  let last = 0;
  let raf = 0;
  let hudT = 0;
  function loop() {
    cancelAnimationFrame(raf);
    const tick = (now: number) => {
      if (state !== 'playing') {
        draw();
        return;
      }
      let dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      if (slow > 0) {
        slow -= dt;
        dt *= 0.35;
      }
      update(dt);
      draw();
      shownScore += (score - shownScore) * 0.2;
      hudT -= dt;
      if (hudT <= 0) {
        hudT = 0.05;
        ui.score.textContent = Math.round(shownScore).toLocaleString();
        ui.combo.textContent = combo > 1 ? `${combo}x combo` : '';
        ui.combo.classList.toggle('hot', combo >= 4);
        updateHud();
      }
      if (state === 'playing') raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  // Idle attract mode: stars drift behind the start screen
  let idleRaf = 0;
  const idle = () => {
    if (state === 'idle' || state === 'over') {
      if (!reduceMotion) {
        for (const s of stars) {
          s.y += (10 + 30 * s.z) / 60;
          if (s.y > H) s.y -= H;
        }
      }
      time += 1 / 60;
      for (const p of parts) {
        p.x += p.vx / 60;
        p.y += p.vy / 60;
        p.life -= 1 / 60;
      }
      parts = parts.filter((p) => p.life > 0);
      draw();
    }
    if (visible) idleRaf = requestAnimationFrame(idle);
  };

  /* ---------- Input ---------- */
  const pointerTo = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    const touch = e.pointerType === 'touch';
    P.tx = (e.clientX - r.left) / scale;
    P.ty = (e.clientY - r.top) / scale - (touch ? 50 : 0);
    pointerActive = true;
  };
  canvas.addEventListener('pointermove', (e) => state === 'playing' && pointerTo(e));
  canvas.addEventListener('pointerdown', (e) => {
    if (state === 'playing') pointerTo(e);
  });
  addEventListener('keydown', (e) => {
    if (state !== 'playing' && state !== 'paused') return;
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'w', 'a', 's', 'd'].includes(k)) {
      if (state === 'playing') e.preventDefault();
    }
    if (k === 'escape' || k === 'p') {
      state === 'playing' ? pause() : resume();
      return;
    }
    if (k === ' ' || k === 'e' || k === 'shift') {
      if (state === 'paused') resume();
      else special();
      return;
    }
    keys.add(k);
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => {
    keys.clear();
    pause();
  });
  document.addEventListener('visibilitychange', () => document.hidden && pause());

  root.querySelectorAll('[data-g-play]').forEach((b) => b.addEventListener('click', start));
  ui.pause.addEventListener('click', resume);
  ui.special.addEventListener('click', (e) => {
    e.stopPropagation();
    special();
  });

  let visible = true;
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (!visible) pause();
      else {
        cancelAnimationFrame(idleRaf);
        idleRaf = requestAnimationFrame(idle);
      }
    },
    { threshold: 0.25 },
  ).observe(screen);

  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(readColours).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });

  readColours();
  resize();
  renderDossier();
  renderBest();
  root.classList.add('game-ready');
  void pointerActive;
}
