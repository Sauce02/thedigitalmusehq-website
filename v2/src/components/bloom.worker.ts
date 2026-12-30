// Draws the hero flower away from the main thread, so scrolling and taps never wait for it.
import * as T from 'three';

const VERT = /* glsl */ `
attribute float aId; uniform float uOpen, uTime, uN; varying vec2 vUv; varying float vId; varying vec3 vPos;
void main() {
  float x = position.x, id = aId / uN;
  float turn = id * 6.28318 * uOpen + (1. - uOpen) * (id - .5) * .22;
  float curl = mix(.02, .62 + .16 * sin(id * 18.85 + uTime * .5), uOpen) * pow(x, 1.7);
  float petal = 1. + uOpen * (.2 * sin(id * 18.85) + .07 * sin(id * 43.98));
  float r = x * 1.42 * petal; float a = turn + curl;
  float lift = uOpen * (.42 * pow(x, 2.2) * (1. + .5 * sin(id * 18.85)) + .025 * sin(uTime * .9 + id * 25.));
  vec3 p = vec3(cos(a) * r, position.y * 1.02 * mix(1., .82 + .18 * petal, uOpen) + lift, sin(a) * r);
  vUv = uv; vId = aId; vec4 w = modelMatrix * vec4(p, 1.); vPos = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FRAG = /* glsl */ `
varying vec2 vUv; varying float vId; varying vec3 vPos; uniform float uN;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos))); vec3 v = normalize(cameraPosition - vPos); if (dot(n, v) < 0.) n = -n;
  float k = floor(vId + .5), id = k / uN, w = fract(id * 3.);
  vec3 lav = vec3(.48,.38,.70), cham = vec3(.69,.56,.37), sage = vec3(.38,.48,.43), ivory = vec3(.95,.92,.87); // the brand colours, in linear light
  vec3 tint = mix(lav, cham, smoothstep(.12, .45, w)); tint = mix(tint, sage, smoothstep(.45, .78, w)); tint = mix(tint, lav, smoothstep(.82, 1., w));
  float edge = pow(vUv.x, 2.4); vec3 c = mix(ivory, tint, edge * .8 + .1);
  // Set type on every page, ragged right, the way a real spread looks from across a room.
  float rows = 26., row = floor(vUv.y * rows), fy = fract(vUv.y * rows);
  float len = .32 + .5 * h(vec2(row, k)); float words = step(.16, h(vec2(floor(vUv.x * 34.), row + k * 7.)));
  float para = step(.14, h(vec2(floor(row / 5.), k + 3.)));
  float aa = fwidth(vUv.y * rows);
  float ink = smoothstep(.36 - aa, .36 + aa, fy) * (1. - smoothstep(.62 - aa, .62 + aa, fy)) * step(.16, vUv.x) * step(vUv.x, .16 + len) * words * para * step(.1, vUv.y) * step(vUv.y, .9);
  c = mix(c, vec3(.16,.13,.2), ink * .5 * (1. - smoothstep(.4, 1.2, aa)));
  float diff = .5 + .5 * dot(n, normalize(vec3(.45, .85, .4))); float rim = pow(1. - abs(dot(n, v)), 3.);
  c *= mix(.42, 1.1, diff) * mix(.5, 1., smoothstep(0., .5, vUv.x)); c += rim * vec3(.30, .24, .42);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

export type BloomMsg = {
  canvas?: OffscreenCanvas;
  w?: number;
  h?: number;
  ratio?: number;
  pages?: number;
  still?: boolean;
  px?: number;
  py?: number;
  scroll?: number;
  run?: boolean;
};
const post = (m: string) => (self as unknown as Worker).postMessage(m);
let draw: ((m: BloomMsg) => void) | undefined;
self.onmessage = (e: MessageEvent<BloomMsg>) => {
  if (e.data.canvas) {
    try {
      draw = setup(e.data);
    } catch {
      post('failed');
    }
  } else draw?.(e.data);
};

function setup({ canvas, w = 1, h = 1, ratio = 1, pages: N = 54, still = false }: BloomMsg) {
  const gl = new T.WebGLRenderer({
    canvas: canvas!,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: still,
  });
  gl.setPixelRatio(ratio);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(30, 1, 0.1, 50);
  const page = new T.PlaneGeometry(1, 1.5, 22, 6);
  page.translate(0.5, 0, 0);
  const geo = new T.InstancedBufferGeometry();
  geo.index = page.index;
  geo.attributes = page.attributes;
  geo.instanceCount = N;
  geo.setAttribute(
    'aId',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: N }, (_, i) => i),
      1,
    ),
  );
  const u = { uOpen: { value: 0 }, uTime: { value: 0 }, uN: { value: N } };
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: T.DoubleSide }),
  );
  mesh.frustumCulled = false;
  const pivot = new T.Group();
  pivot.add(mesh);
  scene.add(pivot);
  const size = (w: number, h: number) => {
    gl.setSize(w, h, false);
    cam.aspect = w / h;
    cam.position.set(0, 3.75, 6.95);
    cam.lookAt(0, 0.12, 0);
    cam.updateProjectionMatrix();
  };
  let px = 0,
    py = 0,
    tx = 0,
    ty = 0,
    s = 0,
    t = 0,
    raf = 0,
    last = performance.now(),
    first = true;
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    const intro = still ? 1 : 1 - Math.pow(1 - Math.min(1, t / 2.2), 4);
    // Opens, slows and stops within 3.5 seconds (WCAG 2.2.2). After that only the pointer and the scroll move it.
    const c = Math.min(t, 3.5),
      drift = still ? 0 : c - (c * c) / 9;
    u.uOpen.value = 0.12 + 0.88 * intro - s * 0.35;
    u.uTime.value = drift;
    tx += (px - tx) * 0.05;
    ty += (py - ty) * 0.05;
    pivot.rotation.set(0.1 + ty * 0.35 + s * 0.5, drift * 0.11 + tx * 0.8 + s * 1.6 - 0.6, -0.16 + tx * 0.12);
    gl.render(scene, cam);
    if (first) {
      first = false;
      post('ready');
    }
    raf = t < 3.5 || Math.abs(px - tx) + Math.abs(py - ty) > 0.002 ? requestAnimationFrame(frame) : 0;
  };
  let on = true;
  const wake = () => {
    if (on && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  size(w, h);
  raf = requestAnimationFrame(frame);
  return (m: BloomMsg) => {
    if (m.w && m.h) size(m.w, m.h);
    if (m.px !== undefined) {
      px = m.px;
      py = m.py ?? 0;
    }
    if (m.scroll !== undefined) s = m.scroll;
    if (m.run !== undefined) {
      on = m.run;
      if (!on) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }
    wake();
  };
}
