/**
 * The hero emblem: a toon-shaded, ink-outlined 3D badge (a hexagon plate with
 * an "N" monogram). It leans toward the cursor, can be dragged to spin, and
 * takes a "hit" when clicked. Lazy-loaded after first paint.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export type EmblemEvents = {
  onHit?: (x: number, y: number) => void;
};

const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();

function polygon(points: [number, number][]) {
  const s = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  return s;
}

function hexagon(r: number) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return polygon(pts);
}

/** A bold, slightly italic "N" built from straight strokes. */
function letterN() {
  const w = 1.3;
  const h = 1.5;
  const t = 0.36; // stroke width
  const k = 0.16; // italic slant
  const sl = (x: number, y: number): [number, number] => [x + y * k, y];
  return polygon([
    sl(-w / 2, -h / 2),
    sl(-w / 2 + t, -h / 2),
    sl(-w / 2 + t, h / 2 - t * 1.9),
    sl(w / 2 - t, -h / 2),
    sl(w / 2, -h / 2),
    sl(w / 2, h / 2),
    sl(w / 2 - t, h / 2),
    sl(w / 2 - t, -h / 2 + t * 1.9),
    sl(-w / 2 + t, h / 2),
    sl(-w / 2, h / 2),
  ]);
}

function toonRamp() {
  const data = new Uint8Array([70, 70, 70, 255, 160, 160, 160, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function startEmblem(canvas: HTMLCanvasElement, reduceMotion: boolean, events: EmblemEvents = {}) {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return null;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envMap = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-3, 4, 6);
  scene.add(key);

  const ramp = toonRamp();
  const toon = {
    plate: new THREE.MeshToonMaterial({ gradientMap: ramp }),
    rim: new THREE.MeshToonMaterial({ gradientMap: ramp }),
    letter: new THREE.MeshToonMaterial({ gradientMap: ramp }),
  };
  const metal = {
    plate: new THREE.MeshPhysicalMaterial({ metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1, envMap, envMapIntensity: 0.7 }),
    rim: new THREE.MeshPhysicalMaterial({ metalness: 1, roughness: 0.22, envMap, envMapIntensity: 1.3 }),
    letter: new THREE.MeshPhysicalMaterial({ metalness: 0.9, roughness: 0.18, envMap, envMapIntensity: 1.4, color: '#dfe6f0' }),
  };
  const mats = { ...toon, ink: new THREE.MeshBasicMaterial({ side: THREE.BackSide }) };
  const parts: { mesh: THREE.Mesh; role: 'plate' | 'rim' | 'letter' }[] = [];
  const hulls: THREE.Mesh[] = [];
  const core = new THREE.MeshBasicMaterial({ color: '#7fe3ff' });
  const paint = () => {
    const mode = document.documentElement.dataset.mode;
    const dark = mode === 'night' || !mode;
    toon.plate.color.set(css('--red') || '#ff3346');
    toon.rim.color.set(css('--gold') || '#ffbe1f');
    toon.letter.color.set(dark ? '#f2f5fb' : '#fffaf0');
    metal.plate.color.set('#9e0c22');
    metal.rim.color.set('#e0a526');
    mats.ink.color.set(dark ? '#000000' : css('--ink') || '#12141c');
    parts.forEach((p) => (p.mesh.material = dark ? metal[p.role] : toon[p.role]));
    hulls.forEach((h) => (h.visible = !dark));
    core.color.set(dark ? '#7fe3ff' : css('--ink') || '#12141c');
  };

  const extrude = (shape: THREE.Shape, depth: number, bevel: number) => {
    const g = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2,
      curveSegments: 6,
    });
    g.center();
    return g;
  };

  /** A mesh plus an inflated back-face copy for the comic ink outline. */
  const inked = (geo: THREE.BufferGeometry, mat: THREE.Material, outline = 0.06, role?: 'plate' | 'rim' | 'letter') => {
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(geo, mat);
    group.add(mesh);
    if (role) parts.push({ mesh, role });
    const hull = new THREE.Mesh(geo, mats.ink);
    if (role) hulls.push(hull);
    geo.computeBoundingBox();
    const size = new THREE.Vector3();
    geo.boundingBox!.getSize(size);
    hull.scale.set(1 + outline / (size.x / 2), 1 + outline / (size.y / 2), 1 + outline / (size.z / 2));
    group.add(hull);
    return group;
  };

  const badge = new THREE.Group();
  const rim = inked(extrude(hexagon(2.1), 0.32, 0.06), mats.rim, 0.07, 'rim');
  const plate = inked(extrude(hexagon(1.72), 0.34, 0.05), mats.plate, 0.05, 'plate');
  plate.position.z = 0.2;
  const letter = inked(extrude(letterN(), 0.32, 0.05), mats.letter, 0.05, 'letter');
  letter.position.z = 0.48;
  // A thin glowing energy line between the rim and the plate
  const ringShape = hexagon(1.86);
  ringShape.holes.push(hexagon(1.78) as unknown as THREE.Path);
  const ring = new THREE.Mesh(new THREE.ShapeGeometry(ringShape), core);
  ring.position.z = 0.24;
  badge.add(rim, plate, letter, ring);
  paint();
  badge.rotation.z = 0;
  scene.add(badge);

  // Small orbiting chips, like debris from an impact.
  const chips: THREE.Group[] = [];
  const chipGeo = extrude(polygon([[0, 0.22], [0.2, -0.14], [-0.2, -0.14]]), 0.08, 0.02);
  for (let i = 0; i < 5; i++) {
    const c = inked(chipGeo, i % 2 ? mats.rim : mats.plate, 0.03, i % 2 ? 'rim' : 'plate');
    c.userData = { a: (i / 5) * Math.PI * 2, r: 2.9 + (i % 2) * 0.35, s: 0.25 + i * 0.04, y: (i - 2) * 0.35 };
    chips.push(c);
    scene.add(c);
  }
  paint();

  /* Interaction */
  const pointer = { x: 0, y: 0 };
  const rot = { x: 0, y: 0, vy: 0 };
  let dragging = false;
  let lastX = 0;
  let moved = 0;
  let punch = 0;
  let wobble = 0;

  const rect = () => canvas.getBoundingClientRect();
  addEventListener(
    'pointermove',
    (e) => {
      const r = rect();
      pointer.x = ((e.clientX - (r.left + r.width / 2)) / innerWidth) * 2;
      pointer.y = ((e.clientY - (r.top + r.height / 2)) / innerHeight) * 2;
      if (dragging) {
        const dx = e.clientX - lastX;
        lastX = e.clientX;
        moved += Math.abs(dx);
        rot.vy = dx * 0.012;
        rot.y += dx * 0.012;
      }
    },
    { passive: true },
  );
  canvas.addEventListener('pointerdown', (e) => {
    dragging = true;
    lastX = e.clientX;
    moved = 0;
    canvas.setPointerCapture(e.pointerId);
  });
  const end = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    if (moved < 6) hit(e.clientX, e.clientY);
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', () => (dragging = false));

  function hit(x: number, y: number) {
    rot.vy += 0.55;
    punch = 1;
    wobble = 1;
    events.onHit?.(x, y);
    if (reduceMotion) render(performance.now());
  }

  /* Size */
  const resize = () => {
    const r = rect();
    if (!r.width || !r.height) return;
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(canvas);
  resize();

  new MutationObserver(() => {
    paint();
    if (reduceMotion) render(performance.now());
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(canvas);

  function render(t: number) {
    const s = t / 1000;
    if (!dragging) {
      rot.y += rot.vy;
      rot.vy *= 0.94;
      // Spring back toward facing the viewer, plus the cursor lean.
      const target = Math.round(rot.y / (Math.PI * 2)) * Math.PI * 2 + pointer.x * 0.45;
      rot.y += (target - rot.y) * (Math.abs(rot.vy) > 0.02 ? 0.004 : 0.06);
    }
    rot.x += (pointer.y * 0.35 - rot.x) * 0.08;
    punch *= 0.88;
    wobble *= 0.93;

    badge.rotation.y = rot.y;
    badge.rotation.x = rot.x + Math.sin(s * 0.9) * 0.04;
    badge.rotation.z = Math.sin(s * 30) * 0.12 * wobble;
    badge.position.y = Math.sin(s * 1.1) * 0.08;
    const sc = 1 + Math.sin(punch * Math.PI) * 0.12;
    badge.scale.setScalar(sc);

    chips.forEach((c) => {
      const d = c.userData;
      const a = d.a + s * d.s;
      c.position.set(Math.cos(a) * d.r, d.y + Math.sin(a * 2) * 0.15, Math.sin(a) * d.r * 0.4);
      c.rotation.set(s * 0.7 + d.a, s * 0.9, s * 0.5);
    });

    renderer.render(scene, camera);
  }

  if (reduceMotion) {
    render(0);
  } else {
    renderer.setAnimationLoop((t) => {
      if (visible && !document.hidden) render(t);
    });
  }

  return {
    hit: () => {
      const r = rect();
      hit(r.left + r.width / 2, r.top + r.height / 2);
    },
  };
}
