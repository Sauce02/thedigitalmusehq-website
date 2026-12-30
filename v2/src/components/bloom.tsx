'use client';
import { useEffect, useRef, useState } from 'react';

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
  vec3 lav = vec3(.56,.44,.83), cham = vec3(.86,.69,.40), sage = vec3(.47,.59,.38), ivory = vec3(.97,.93,.86);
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

/** The hero object: a book that opens until it becomes a flower. Falls back to a still image. */
export function Bloom({ className = '' }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = box.current!;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nav = navigator as Navigator & { connection?: { saveData?: boolean } };
    if (still || nav.connection?.saveData) return;
    let dead = false, stop = () => {};
    const start = async () => {
      const T = await import('three');
      if (dead) return;
      let gl: InstanceType<typeof T.WebGLRenderer>;
      try { gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: location.hash === '#poster' }); } catch { return; }
      const small = innerWidth < 768, N = small ? 54 : 84;
      gl.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
      const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 50);
      const page = new T.PlaneGeometry(1, 1.5, 22, 6); page.translate(0.5, 0, 0);
      const geo = new T.InstancedBufferGeometry(); geo.index = page.index; geo.attributes = page.attributes; geo.instanceCount = N;
      geo.setAttribute('aId', new T.InstancedBufferAttribute(Float32Array.from({ length: N }, (_, i) => i), 1));
      const u = { uOpen: { value: 0 }, uTime: { value: 0 }, uN: { value: N } };
      const mat = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, side: T.DoubleSide });
      const mesh = new T.Mesh(geo, mat); mesh.frustumCulled = false;
      const pivot = new T.Group(); pivot.add(mesh); scene.add(pivot);
      el.appendChild(gl.domElement); gl.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
      const size = () => { const r = el.getBoundingClientRect(); gl.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; cam.position.set(0, 3.3, 6.1); cam.lookAt(0, 0.12, 0); cam.updateProjectionMatrix(); };
      size(); const ro = new ResizeObserver(size); ro.observe(el);
      let px = 0, py = 0, tx = 0, ty = 0, raf = 0, seen = true, last = performance.now(), t = 0; const poster = location.hash === '#poster';
      const point = (e: PointerEvent) => { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; };
      addEventListener('pointermove', point, { passive: true });
      const frame = (now: number) => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
        const intro = poster ? 1 : 1 - Math.pow(1 - Math.min(1, t / 2.2), 4), s = Math.min(1, scrollY / innerHeight);
        u.uOpen.value = 0.12 + 0.88 * intro - s * 0.35; u.uTime.value = poster ? 0 : t;
        tx += (px - tx) * 0.05; ty += (py - ty) * 0.05;
        pivot.rotation.set(0.1 + ty * 0.35 + s * 0.5, (poster ? 0 : t * 0.11) + tx * 0.8 + s * 1.6 - 0.6, -0.16 + tx * 0.12);
        gl.render(scene, cam); if (seen && !document.hidden) raf = requestAnimationFrame(frame);
      };
      const wake = () => { cancelAnimationFrame(raf); last = performance.now(); if (seen && !document.hidden) raf = requestAnimationFrame(frame); };
      const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }); io.observe(el);
      document.addEventListener('visibilitychange', wake); setOn(true);
      stop = () => { cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); removeEventListener('pointermove', point); document.removeEventListener('visibilitychange', wake); page.dispose(); geo.dispose(); mat.dispose(); gl.dispose(); gl.domElement.remove(); };
    };
    // After first paint, so the headline is never waiting for it.
    const idle = 'requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300);
    return () => { dead = true; 'cancelIdleCallback' in window ? cancelIdleCallback(idle as number) : clearTimeout(idle as number); stop(); };
  }, []);
  return (
    <div ref={box} className={`bloom relative ${className}`} role="img" aria-label="A book opened all the way round, its pages forming a flower in lavender, champagne and sage">
      <img src="/images/bloom.webp" alt="" width={1400} height={1400} className="absolute inset-0 h-full w-full object-contain transition-opacity duration-300" style={{ opacity: on ? 0 : 1 }} fetchPriority="high" />
    </div>
  );
}
