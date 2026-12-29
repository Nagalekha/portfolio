/**
 * Elemental fluid: a full-screen fragment shader of domain-warped noise in the
 * four element colours. Reacts to the pointer, pauses when hidden, and renders
 * a single still frame when the user prefers reduced motion.
 */
const VERT = `attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uHover;
uniform vec3 uBg;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;
uniform float uDay;

float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  mat2 r = mat2(.8, .6, -.6, .8);
  for(int i = 0; i < 5; i++){ v += a*noise(p); p = r*p*2.02; a *= .5; }
  return v;
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  vec2 p = (uv - .5) * vec2(asp, 1.);
  vec2 m = (uMouse - .5) * vec2(asp, 1.);
  float t = uTime * .045;

  // Lens around the pointer.
  vec2 dm = p - m;
  float d = length(dm);
  p -= dm * .22 * exp(-d*d*7.) * uHover;

  vec2 q = vec2(fbm(p*1.3 + vec2(0., t)), fbm(p*1.3 + vec2(5.2, 1.3) - t));
  vec2 r = vec2(fbm(p*1.5 + 3.6*q + vec2(1.7, 9.2) + t*1.4), fbm(p*1.5 + 3.6*q + vec2(8.3, 2.8) - t*1.1));
  float f = fbm(p*1.7 + 3.8*r);

  vec3 col = mix(uC0, uC1, smoothstep(.2, .8, q.x));
  col = mix(col, uC2, smoothstep(.35, .85, r.y));
  col = mix(col, uC3, smoothstep(.55, 1., length(q) * .9) * .7);

  // Ribbons of light where the warped field folds.
  float ribbon = smoothstep(.42, .95, f*f*1.9 + .25*r.x);
  float glow = exp(-d*d*5.) * .35 * uHover;

  // Keep the left side (where the headline sits) calmer.
  float side = mix(.35, 1., smoothstep(-.2, .9, uv.x));
  float vign = smoothstep(1.25, .25, length((uv - vec2(.6, .5)) * vec2(1.1, 1.4)));

  vec3 night = uBg + col * (ribbon * 1.05 + glow) * side * vign;
  vec3 day = mix(uBg, col, clamp((ribbon * .55 + glow * .6) * side * vign, 0., 1.));
  vec3 outc = mix(night, day, uDay);

  // Dither to avoid banding.
  outc += (hash(gl_FragCoord.xy + uTime) - .5) / 255.;
  gl_FragColor = vec4(outc, 1.);
}`;

function hexToRgb(v: string): [number, number, number] {
  const c = document.createElement('canvas').getContext('2d')!;
  c.fillStyle = v || '#000';
  const hex = c.fillStyle as string; // normalised to #rrggbb
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function startFluid(canvas: HTMLCanvasElement, reduceMotion: boolean) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return;

  const compile = (type: number, src: string) => {
    const s = gl.createShader(type)!;
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  let prog: WebGLProgram;
  try {
    prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  } catch {
    return;
  }
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const U = (n: string) => gl.getUniformLocation(prog, n);
  const uRes = U('uRes'), uTime = U('uTime'), uMouse = U('uMouse'), uHover = U('uHover');
  const uBg = U('uBg'), uDay = U('uDay');
  const uC = [U('uC0'), U('uC1'), U('uC2'), U('uC3')];

  const root = document.documentElement;
  const setColours = () => {
    const cs = getComputedStyle(root);
    gl.uniform3fv(uBg, hexToRgb(cs.getPropertyValue('--bg').trim()));
    ['--water', '--earth', '--fire', '--air'].forEach((v, i) =>
      gl.uniform3fv(uC[i], hexToRgb(cs.getPropertyValue(v).trim())),
    );
    gl.uniform1f(uDay, root.dataset.mode === 'day' ? 1 : 0);
  };

  // Render below native resolution: the field is soft, so nobody can tell.
  const scale = 0.5;
  const resize = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * dpr * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * dpr * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uRes, canvas.width, canvas.height);
  };

  const mouse = { x: 0.72, y: 0.55, tx: 0.72, ty: 0.55, h: 0, th: 0 };
  addEventListener(
    'pointermove',
    (e) => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = (e.clientX - r.left) / r.width;
      mouse.ty = 1 - (e.clientY - r.top) / r.height;
      mouse.th = 1;
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => (mouse.th = 0));

  let running = false;
  let visible = true;
  let raf = 0;
  const t0 = performance.now() - 20000;
  const frame = (now: number) => {
    mouse.x += (mouse.tx - mouse.x) * 0.06;
    mouse.y += (mouse.ty - mouse.y) * 0.06;
    mouse.h += (mouse.th - mouse.h) * 0.04;
    gl.uniform2f(uMouse, mouse.x, mouse.y);
    gl.uniform1f(uHover, mouse.h);
    gl.uniform1f(uTime, (now - t0) / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (running) raf = requestAnimationFrame(frame);
  };
  const start = () => {
    if (running || reduceMotion || !visible || document.hidden || root.dataset.mode === 'plain') return;
    running = true;
    raf = requestAnimationFrame(frame);
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
  };

  setColours();
  resize();
  frame(performance.now());
  canvas.classList.add('is-ready');
  start();

  addEventListener('resize', () => {
    resize();
    if (!running) frame(performance.now());
  });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    visible ? start() : stop();
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
  document.addEventListener('modechange', () => {
    setColours();
    stop();
    frame(performance.now());
    start();
  });
}
