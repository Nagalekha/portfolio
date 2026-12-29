/**
 * The hero playground: glossy candy-coloured 3D shapes that float, dodge the
 * cursor, wobble when poked, and can be grabbed and thrown. Lazy-loaded.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

type Body = {
  mesh: THREE.Mesh;
  home: THREE.Vector3;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  phase: number;
  size: number;
  scale: number;
  scaleVel: number;
  colour: string;
};

export type PlaygroundEvents = {
  onPop?: (x: number, y: number, colour: string) => void;
};

const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

function starShape(outer = 1, inner = 0.48, points = 5) {
  const s = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

function heartShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.9);
  s.bezierCurveTo(-0.2, -0.7, -1.1, -0.2, -1.1, 0.35);
  s.bezierCurveTo(-1.1, 0.85, -0.6, 1.1, -0.3, 1.0);
  s.bezierCurveTo(-0.1, 0.95, 0, 0.8, 0, 0.65);
  s.bezierCurveTo(0, 0.8, 0.1, 0.95, 0.3, 1.0);
  s.bezierCurveTo(0.6, 1.1, 1.1, 0.85, 1.1, 0.35);
  s.bezierCurveTo(1.1, -0.2, 0.2, -0.7, 0, -0.9);
  return s;
}

const extrude = (shape: THREE.Shape, depth = 0.45) => {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.18,
    bevelSize: 0.14,
    bevelSegments: 8,
    curveSegments: 24,
  });
  g.center();
  return g;
};

export function startPlayground(canvas: HTMLCanvasElement, reduceMotion: boolean, events: PlaygroundEvents = {}) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.75;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 18);

  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(4, 6, 8);
  scene.add(key, new THREE.AmbientLight('#ffffff', 0.35));

  const group = new THREE.Group();
  scene.add(group);

  const geos = {
    sphere: new THREE.SphereGeometry(1, 64, 64),
    torus: new THREE.TorusGeometry(0.78, 0.34, 48, 120),
    box: new RoundedBoxGeometry(1.45, 1.45, 1.45, 6, 0.32),
    capsule: new THREE.CapsuleGeometry(0.52, 1.05, 12, 32),
    knot: new THREE.TorusKnotGeometry(0.62, 0.22, 200, 28),
    star: extrude(starShape()),
    heart: extrude(heartShape(), 0.4),
    gem: new THREE.IcosahedronGeometry(1, 0),
    cone: new THREE.ConeGeometry(0.85, 1.5, 48, 1),
  };

  const palette = ['--pink', '--orange', '--yellow', '--mint', '--blue', '--purple'];
  // [geometry, colour var, x, y, z, size] in a layout that leaves room for text on the left.
  const layout: [keyof typeof geos, string, number, number, number, number][] = [
    ['star', '--yellow', 3.2, 2.6, 0.5, 1.15],
    ['torus', '--pink', 6.2, 1.2, -0.5, 1.2],
    ['sphere', '--blue', 4.1, -0.6, 1.2, 1.0],
    ['heart', '--pink', 7.4, -2.4, 0.2, 0.95],
    ['box', '--mint', 1.9, -2.9, -0.8, 0.9],
    ['knot', '--purple', 5.4, -3.6, -1.2, 1.05],
    ['capsule', '--orange', 8.6, 2.9, -1.5, 0.95],
    ['gem', '--mint', 7.2, 4.4, -2.2, 0.8],
    ['cone', '--yellow', 9.2, -0.4, -2.4, 0.8],
    ['sphere', '--orange', 2.2, 4.6, -3, 0.6],
    ['torus', '--blue', -1.4, 4.9, -4.5, 0.6],
    ['star', '--purple', -0.4, -4.8, -3.5, 0.65],
  ];

  const bodies: Body[] = layout.map(([g, colourVar, x, y, z, size], i) => {
    const colour = css(colourVar) || '#ff4f9a';
    const special = g === 'sphere' && i === 2;
    const mat = new THREE.MeshPhysicalMaterial({
      color: colour,
      roughness: special ? 0.05 : 0.28,
      metalness: 0.02,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      sheen: 0.15,
      sheenColor: new THREE.Color('#ffffff'),
      iridescence: special ? 1 : 0.25,
      iridescenceIOR: 1.4,
    });
    const mesh = new THREE.Mesh(geos[g], mat);
    mesh.position.set(x, y, z);
    mesh.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
    mesh.scale.setScalar(0.0001);
    mesh.userData.colourVar = colourVar;
    group.add(mesh);
    return {
      mesh,
      home: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(),
      spin: new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.2),
      phase: Math.random() * Math.PI * 2,
      size,
      scale: 0,
      scaleVel: 0,
      colour,
    };
  });
  void palette;

  /* ---- Layout per breakpoint ---- */
  let mobile = false;
  const homes = bodies.map((b) => b.home.clone());
  const resize = () => {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    mobile = w < 860;
    // Visible half-width at z=0, so the layout scales with the viewport.
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const halfW = halfH * camera.aspect;
    bodies.forEach((b, i) => {
      const [hx, hy, hz] = homes[i].toArray();
      if (mobile) {
        // Compact cluster that fills the top band.
        b.home.set((hx / 10) * halfW * 1.7 - halfW * 0.55, (hy / 5) * halfH * 0.8, hz);
      } else {
        // Map design x (−2..10) onto the right ~60% of the screen.
        b.home.set(halfW * 0.14 + (hx / 10) * halfW * 0.84, (hy / 5) * halfH * 0.72, hz);
      }
    });
  };
  resize();

  /* ---- Pointer ---- */
  const ndc = new THREE.Vector2(9, 9);
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const pointer3 = new THREE.Vector3(999, 999, 0);
  const prevPointer3 = new THREE.Vector3();
  let pointerIn = false;
  let dragged: Body | null = null;
  let dragOffset = new THREE.Vector3();
  let downAt = { x: 0, y: 0, t: 0 };

  const setNdc = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    pointerIn = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  };
  const pick = () => {
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(group.children, false)[0];
    return hit ? bodies.find((b) => b.mesh === hit.object) || null : null;
  };
  const projectPointer = (z = 0) => {
    ray.setFromCamera(ndc, camera);
    plane.constant = -z;
    const out = new THREE.Vector3();
    ray.ray.intersectPlane(plane, out);
    out.y -= group.position.y;
    return out;
  };

  const poke = (b: Body, strength = 1) => {
    b.scaleVel += 0.9 * strength;
    b.spin.x += (Math.random() - 0.5) * 6 * strength;
    b.spin.y += (Math.random() - 0.5) * 6 * strength;
  };

  addEventListener(
    'pointermove',
    (e) => {
      setNdc(e);
      if (!dragged) {
        const over = pointerIn ? pick() : null;
        canvas.classList.toggle('is-grab', !!over);
      }
    },
    { passive: true },
  );
  canvas.addEventListener('pointerdown', (e) => {
    setNdc(e);
    const b = pick();
    downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    if (!b) return;
    // On touch, a tap pokes; only mice and pens drag (so touch can still scroll).
    if (e.pointerType === 'touch') {
      poke(b, 1.2);
      b.vel.add(new THREE.Vector3((Math.random() - 0.5) * 14, 8 + Math.random() * 6, 0));
      events.onPop?.(e.clientX, e.clientY, b.colour);
      return;
    }
    dragged = b;
    dragOffset = b.mesh.position.clone().sub(projectPointer(b.mesh.position.z));
    prevPointer3.copy(b.mesh.position);
    canvas.classList.add('is-grabbing');
    canvas.setPointerCapture(e.pointerId);
    poke(b, 0.5);
  });
  const release = (e: PointerEvent) => {
    if (!dragged) return;
    const b = dragged;
    dragged = null;
    canvas.classList.remove('is-grabbing');
    const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
    if (moved < 6 && performance.now() - downAt.t < 350) {
      // A click: pop it.
      poke(b, 1.4);
      b.vel.add(new THREE.Vector3((Math.random() - 0.5) * 10, 10, 0));
      events.onPop?.(e.clientX, e.clientY, b.colour);
    } else {
      b.vel.multiplyScalar(1.4); // throw
    }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  document.addEventListener('pointerleave', () => {
    pointerIn = false;
    ndc.set(9, 9);
  });

  /* ---- Colours follow the theme ---- */
  document.addEventListener('modechange', () => {
    bodies.forEach((b) => {
      b.colour = css(b.mesh.userData.colourVar) || b.colour;
      (b.mesh.material as THREE.MeshPhysicalMaterial).color.set(b.colour);
    });
    if (!running) render(performance.now());
  });

  /* ---- Simulation ---- */
  let last = performance.now();
  const start = last;
  let scrollShift = 0;
  const tmp = new THREE.Vector3();

  const step = (now: number) => {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    const t = (now - start) / 1000;

    if (pointerIn) pointer3.copy(projectPointer(0));
    else pointer3.set(999, 999, 0);

    bodies.forEach((b, i) => {
      // Pop in, staggered, with a springy overshoot.
      const target = t > 0.15 + i * 0.07 ? 1 : 0;
      b.scaleVel += (target - b.scale) * 90 * dt;
      b.scaleVel *= Math.pow(0.0009, dt);
      b.scale += b.scaleVel * dt * 6;
      const s = Math.max(0.0001, b.scale) * b.size * (mobile ? 0.6 : 0.82);
      b.mesh.scale.setScalar(s);

      const p = b.mesh.position;
      if (b === dragged) {
        const target3 = projectPointer(p.z).add(dragOffset);
        b.vel.copy(target3).sub(p).divideScalar(Math.max(dt, 0.001)).multiplyScalar(0.5);
        p.lerp(target3, 0.5);
      } else {
        // Float around home.
        tmp.copy(b.home);
        tmp.y += Math.sin(t * 0.9 + b.phase) * 0.35;
        tmp.x += Math.cos(t * 0.6 + b.phase) * 0.18;
        const spring = tmp.sub(p).multiplyScalar(6);
        // Dodge the cursor.
        const d = p.distanceTo(pointer3);
        const radius = 2.6 * b.size;
        if (d < radius) {
          const push = p.clone().sub(pointer3).setZ(0).normalize().multiplyScalar((radius - d) * 40);
          spring.add(push);
        }
        b.vel.addScaledVector(spring, dt);
        b.vel.multiplyScalar(Math.pow(0.12, dt));
        p.addScaledVector(b.vel, dt);
      }

      // Gentle collisions so they bump each other.
      for (let j = i + 1; j < bodies.length; j++) {
        const o = bodies[j];
        const minD = (b.size + o.size) * (mobile ? 0.6 : 0.82) * 0.95;
        const dv = p.clone().sub(o.mesh.position);
        const dd = dv.length();
        if (dd > 0 && dd < minD) {
          dv.multiplyScalar(((minD - dd) / dd) * 0.5);
          if (b !== dragged) p.add(dv);
          if (o !== dragged) o.mesh.position.sub(dv);
          b.vel.addScaledVector(dv, 8);
          o.vel.addScaledVector(dv, -8);
        }
      }

      b.spin.multiplyScalar(Math.pow(0.35, dt));
      b.mesh.rotation.x += (0.15 + b.spin.x) * dt;
      b.mesh.rotation.y += (0.22 + b.spin.y) * dt;
      b.mesh.rotation.z += b.spin.z * dt;
    });

    // Drift upwards as the hero scrolls away.
    group.position.y += (scrollShift - group.position.y) * 0.12;
    group.rotation.y += ((ndc.x < 2 ? ndc.x * 0.06 : 0) - group.rotation.y) * 0.05;
  };

  const render = (now: number) => {
    if (!reduceMotion) step(now);
    renderer.render(scene, camera);
  };

  let running = false;
  let visible = true;
  let raf = 0;
  const loop = (now: number) => {
    render(now);
    if (running) raf = requestAnimationFrame(loop);
  };
  const play = () => {
    if (running || reduceMotion || !visible || document.hidden || document.documentElement.dataset.mode === 'plain') return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  };
  const pause = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  if (reduceMotion) {
    bodies.forEach((b) => {
      b.scale = 1;
      b.mesh.scale.setScalar(b.size * (mobile ? 0.62 : 1));
      b.mesh.position.copy(b.home);
    });
  }
  render(performance.now());
  canvas.classList.add('is-ready');
  play();

  addEventListener('resize', () => {
    resize();
    if (!running) render(performance.now());
  });
  addEventListener(
    'scroll',
    () => {
      scrollShift = (scrollY / innerHeight) * 4;
    },
    { passive: true },
  );
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    visible ? play() : pause();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : play()));
  document.addEventListener('modechange', () => {
    pause();
    play();
  });

  return {
    /** Nudge every shape (used by the confetti easter egg). */
    shake() {
      bodies.forEach((b) => {
        poke(b, 1);
        b.vel.add(new THREE.Vector3((Math.random() - 0.5) * 20, (Math.random() - 0.2) * 20, 0));
      });
    },
  };
}
