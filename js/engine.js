import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
export { THREE };
export const PI = Math.PI;
export const $ = s => document.querySelector(s);
export const sc = $('#scene'), ov = $('#ov'), ui = $('#ui');

/* ---------- renderer ---------- */
export const GFX = { hi: (() => { try { return localStorage.getItem('fd_gfx') !== 'lo' } catch (e) { return true } })() };
export const R = new THREE.WebGLRenderer({ antialias: true, canvas: $('#gl'), powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, GFX.hi ? 2 : 1.25));
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.outputEncoding = THREE.sRGBEncoding; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
R.physicallyCorrectLights = false;
/* ---------- cinematic post-processing: HDR buffer with MSAA → soft bloom → ACES tone map + colour grade + vignette ---------- */
const FinalShader = {
  uniforms: { tDiffuse: { value: null }, exposure: { value: 1 }, sat: { value: 1.15 }, vig: { value: .32 }, warm: { value: .02 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float exposure, sat, vig, warm; varying vec2 vUv;
    vec3 RRT(vec3 v){ vec3 a = v*(v+0.0245786)-0.000090537; vec3 b = v*(0.983729*v+0.4329510)+0.238081; return a/b; }
    vec3 aces(vec3 c){ const mat3 I = mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777));
      const mat3 O = mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));
      c *= exposure/0.6; c = I*c; c = RRT(c); c = O*c; return clamp(c,0.,1.); }
    vec3 toSRGB(vec3 c){ return mix(c*12.92, pow(c, vec3(.41666))*1.055-.055, step(.0031308, c)); }
    void main(){ vec3 c = aces(texture2D(tDiffuse, vUv).rgb);
      float l = dot(c, vec3(.2126,.7152,.0722)); c = mix(vec3(l), c, sat);
      c += vec3(warm, warm*.4, -warm*.6) * (1.-l);
      c = toSRGB(c); c = c*c*(3.-2.*c)*.3 + c*.7;
      float d = length((vUv-.5)*vec2(1.,1.15)); c *= mix(1., smoothstep(.95,.32,d), vig);
      gl_FragColor = vec4(c, 1.); }`
};
let comp = null, rpass = null, bloom = null, fin = null;
function buildComposer() {
  try {
    const sz = R.getDrawingBufferSize(new THREE.Vector2()); const ext = R.extensions;
    const hdr = R.capabilities.isWebGL2 && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float'));
    const rt = new THREE.WebGLRenderTarget(sz.x, sz.y, { type: hdr ? THREE.HalfFloatType : THREE.UnsignedByteType, samples: R.capabilities.isWebGL2 ? 4 : 0 });
    comp = new EffectComposer(R, rt); comp.setPixelRatio(R.getPixelRatio());
    rpass = new RenderPass(W.s, W.c); comp.addPass(rpass);
    bloom = new UnrealBloomPass(new THREE.Vector2(sz.x, sz.y), .25, .35, hdr ? .97 : .9); comp.addPass(bloom);
    fin = new ShaderPass(FinalShader); comp.addPass(fin);
  } catch (e) { comp = null; GFX.hi = false }
}
export function setGfx(hi) { GFX.hi = hi; try { localStorage.setItem('fd_gfx', hi ? 'hi' : 'lo') } catch (e) { } R.setPixelRatio(Math.min(devicePixelRatio, hi ? 2 : 1.25)); if (hi && !comp) buildComposer(); resize() }
export const W = { s: new THREE.Scene(), c: new THREE.PerspectiveCamera(50, 1, .1, 400), u: null, o: {}, chars: [], post: [] };
let ENV = null;
// soft studio-like image based lighting for indoor rooms (reflections on floors, metal, skin)
export function indoor(w, k = .38) { try { if (!ENV) { const pm = new THREE.PMREMGenerator(R); ENV = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose() } w.s.environment = ENV; W.envK = k; w.envK = k } catch (e) { } }
export function resize() { const w = sc.clientWidth, h = sc.clientHeight; R.setSize(w, h, false); if (comp) { comp.setPixelRatio(R.getPixelRatio()); comp.setSize(w, h) } W.c.aspect = w / h; W.c.updateProjectionMatrix() }
addEventListener('resize', resize);
let T = 0, lt = performance.now(), envTick = 0;
// every scene gets image-based light: outdoor scenes a sky/ground probe, rooms a studio probe (set by indoor())
let SKYENV = null;
function skyEnv() { if (SKYENV) return SKYENV; const sc2 = new THREE.Scene(); const g = new THREE.SphereGeometry(10, 32, 16); const cols = []; const p = g.attributes.position; const top = new THREE.Color(0x3d6fb8), hor = new THREE.Color(0x9fb4c8), gnd = new THREE.Color(0x3c4632); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 10; const c = y > 0 ? hor.clone().lerp(top, Math.pow(y, .6)) : hor.clone().lerp(gnd, Math.min(1, -y * 4)); cols.push(c.r, c.g, c.b) } g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); sc2.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))); const pm = new THREE.PMREMGenerator(R); SKYENV = pm.fromScene(sc2, .02).texture; pm.dispose(); return SKYENV }
function tuneEnv() { const s = W.s; if (s.environment && !s.userData.ambCut) { let n = 0; s.traverse(o => { if (o.isHemisphereLight || o.isAmbientLight) { o.intensity *= .75; n++ } }); if (n) s.userData.ambCut = 1 } if (s.userData.sky && s.fog && !s.userData.fogSet) { s.fog.color.set(0xa9cdf3); s.userData.fogSet = 1 }  const k = W.envK ?? .3; s.traverse(o => { const m = o.material; if (m && !Array.isArray(m) && m.isMeshStandardMaterial && m.userData.envK !== k) { m.envMapIntensity = k; m.userData.envK = k } }) }
export const clock = { get t() { return T } };
function frame(now) {
  const dt = Math.min(.05, (now - lt) / 1000); lt = now; T += dt;
  for (const p of W.chars) { const u = p.userData; if (W.far2 && p.parent && p.position.distanceToSquared(W.c.position) > W.far2) continue; if (u.bent && u.bent.size) { u.bent.forEach((q, b) => b.quaternion.copy(q)); u.bent.clear() } u.mixer.update(dt); u.post && u.post(dt, T) } // undo last frame's hand-made bends first, so they never pile up when a clip doesn't rewrite a bone
  if (W.u) W.u(dt, T);
  if (++envTick % 30 === 1 || envTick < 4) tuneEnv();
  if (GFX.hi && comp) { const s = W.s; rpass.scene = s; rpass.camera = W.c; fin.uniforms.exposure.value = R.toneMappingExposure; bloom.strength = W.bloom ?? .25;
    // three blends fog (and clears the background) after tone mapping in sRGB space; in the HDR buffer that happens before it, so feed it the linear colour
    const fc = s.fog && s.fog.color, bc = s.background && s.background.isColor ? s.background : null; const f0 = fc && fc.getHex(), b0 = bc && bc.getHex();
    if (fc) fc.convertSRGBToLinear().multiplyScalar(.8); if (bc) bc.convertSRGBToLinear().multiplyScalar(.8);
    comp.render(dt); if (fc) fc.setHex(f0); if (bc) bc.setHex(b0) } else R.render(W.s, W.c);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

export function newWorld(bg, fov = 50) {
  const disp = o => { if (o.userData.keep) return; if (!o.isSkinnedMesh) { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose() }) } o.children.forEach(disp) };
  disp(W.s);
  W.c.children.slice().forEach(c => W.c.remove(c));
  W.s = new THREE.Scene(); W.s.background = new THREE.Color(bg);
  W.c = new THREE.PerspectiveCamera(fov, 1, .1, 400);
  W.u = null; W.o = {}; W.chars = []; W.envK = undefined; W.bloom = undefined; W.far2 = 0; envTick = 0;
  if (SKYS.includes(bg)) skyDome(W.s, bg); else if (NIGHTS.includes(bg)) starDome(W.s, bg);
  if (!comp && GFX.hi) buildComposer();
  resize(); return W;
}

const SKYS = [0x87c6ff, 0x9fd9ff, 0x9fd4ff], NIGHTS = [0x0c1630, 0x0a1028, 0x05081a];
let SKYT = null, START = null;
function skyDome(s, bg) {
  if (!SKYT) SKYT = ctex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h / 2); gr.addColorStop(0, '#1d5cc0'); gr.addColorStop(.75, '#5c9fe6'); gr.addColorStop(1, '#a9cdf3'); g.fillStyle = gr; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#a9cdf3'; g.fillRect(0, h / 2, w, h / 2);
    for (let i = 0; i < 14; i++) { const x = Math.random() * w, y = h * (.18 + Math.random() * .24), r = 14 + Math.random() * 26; for (let k = 0; k < 7; k++) { const cx = x + (Math.random() - .5) * r * 2.4, cy = y + (Math.random() - .5) * r * .35, rr = r * (.4 + Math.random() * .5); const cg = g.createRadialGradient(cx, cy, 0, cx, cy, rr); cg.addColorStop(0, 'rgba(255,255,255,.7)'); cg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = cg; g.beginPath(); g.ellipse(cx, cy, rr * 1.6, rr * .6, 0, 0, PI * 2); g.fill() } }
    const sg = g.createRadialGradient(w * .62, h * .22, 0, w * .62, h * .22, 90); sg.addColorStop(0, 'rgba(255,250,235,1)'); sg.addColorStop(.12, 'rgba(255,245,220,.9)'); sg.addColorStop(1, 'rgba(255,240,210,0)'); g.fillStyle = sg; g.fillRect(0, 0, w, h) });
  const m = new THREE.Mesh(new THREE.SphereGeometry(390, 48, 24), new THREE.MeshBasicMaterial({ map: SKYT, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -10; m.userData.keep = 1; m.userData.sky = 1; s.add(m); s.userData.sky = m; s.background = new THREE.Color(0xa9cdf3);
  m.onBeforeRender = (r, sc2, cam) => { m.position.copy(cam.position) };
}
function starDome(s, bg) {
  if (!START) START = ctex(1024, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h / 2); gr.addColorStop(0, '#02040e'); gr.addColorStop(1, '#16244a'); g.fillStyle = gr; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#16244a'; g.fillRect(0, h / 2, w, h / 2); for (let i = 0; i < 900; i++) { const y = Math.random() * h * .48; g.fillStyle = `rgba(255,255,255,${.3 + Math.random() * .7})`; const r = Math.random() < .08 ? 1.6 : .8; g.fillRect(Math.random() * w, y, r, r) } const mg = g.createRadialGradient(w * .3, h * .18, 0, w * .3, h * .18, 40); mg.addColorStop(0, 'rgba(255,255,240,1)'); mg.addColorStop(.25, 'rgba(240,240,255,.9)'); mg.addColorStop(1, 'rgba(200,210,255,0)'); g.fillStyle = mg; g.fillRect(0, 0, w, h) });
  const m = new THREE.Mesh(new THREE.SphereGeometry(390, 48, 24), new THREE.MeshBasicMaterial({ map: START, side: THREE.BackSide, fog: false, depthWrite: false }));
  m.renderOrder = -10; m.userData.keep = 1; s.add(m); m.onBeforeRender = (r, sc2, cam) => { m.position.copy(cam.position) };
}
/* ---------- helpers ---------- */
export const mat = (c, o) => (c && c.isMaterial) ? c : new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .75, metalness: 0 }, o || {}));
export function add(par, geo, m, x = 0, y = 0, z = 0) { const me = new THREE.Mesh(geo, mat(m)); me.position.set(x, y, z); me.castShadow = true; me.receiveShadow = true; par.add(me); return me }
export const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const C = (rt, rb, h, s = 18, open = false) => new THREE.CylinderGeometry(rt, rb, h, s, 1, open);
export const Sp = (r, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
export function light(s, o = {}) {
  const { hemi = [0xcfe8ff, 0x4a6b3a, .75], sun = [0xfff4e0, 1.15], pos = [8, 14, 7], range = 16, target = [0, 0, 0], map = GFX.hi ? 2048 : 1024 } = o;
  s.add(new THREE.HemisphereLight(hemi[0], hemi[1], hemi[2]));
  const d = new THREE.DirectionalLight(sun[0], sun[1]); d.position.set(...pos); d.target.position.set(...target); s.add(d.target);
  d.castShadow = true; d.shadow.mapSize.set(map, map); const k = d.shadow.camera; k.left = k.bottom = -range; k.right = k.top = range; k.far = 120; d.shadow.bias = -.0004; d.shadow.normalBias = .02; d.shadow.radius = 3; s.add(d); return d;
}
export function ctex(w, h, draw, rx = 1, ry = 1) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = R.capabilities.getMaxAnisotropy ? Math.min(8, R.capabilities.getMaxAnisotropy()) : 4; return t }
export const grassT = (rx, ry) => ctex(512, 512, (g, w, h) => { g.fillStyle = '#3d9a3f'; g.fillRect(0, 0, w, h); g.fillStyle = '#47a848'; g.fillRect(0, 0, w / 2, h);
  for (let i = 0; i < 60; i++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 60; const cg = g.createRadialGradient(x, y, 0, x, y, r); cg.addColorStop(0, Math.random() < .5 ? 'rgba(20,70,20,.12)' : 'rgba(150,200,90,.10)'); cg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = cg; g.fillRect(x - r, y - r, r * 2, r * 2) }
  for (let i = 0; i < 9000; i++) { const x = Math.random() * w, y = Math.random() * h; g.strokeStyle = `rgba(${25 + Math.random() * 60 | 0},${95 + Math.random() * 95 | 0},${25 + Math.random() * 30 | 0},.45)`; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 2, y - 2 - Math.random() * 4); g.stroke() } }, rx, ry);
export const ballT = () => ctex(256, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#151515'; [[0, 20], [64, 20], [128, 20], [192, 20], [256, 20], [32, 64], [96, 64], [160, 64], [224, 64], [0, 108], [64, 108], [128, 108], [192, 108], [256, 108]].forEach(([x, y]) => { g.beginPath(); for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2 - PI / 2; g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14) } g.fill() }) });
export const winT = (col, ry) => ctex(128, 128, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let y = 10; y < h; y += 32)for (let x = 10; x < w; x += 30) { g.fillStyle = Math.random() < .3 ? '#ffe9a8' : '#2c3e50'; g.fillRect(x, y, 18, 20) } }, 1, ry);
export const plankT = () => ctex(256, 256, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#a8774a' : '#b5834f'; g.fillRect(0, i * 32, 256, 32); g.fillStyle = '#0002'; g.fillRect(0, i * 32, 256, 2) } }, 3, 3);
export const tileT = (a, b, r) => ctex(128, 128, (g, w, h) => { for (let y = 0; y < 4; y++)for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 32, y * 32, 32, 32) } g.strokeStyle = '#0002'; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke() } }, r, r);
export const ballMat = () => new THREE.MeshStandardMaterial({ map: ballT(), roughness: .45 });
export function ball(par, x = 0, y = .11, z = 0) { return add(par, Sp(.11, 24, 16), ballMat(), x, y, z) }
export function label(text, { bg = '#000c', fg = '#fff', size = 44, w = 512, scale = 1.6 } = {}) {
  const t = ctex(w, 128, (g) => { g.fillStyle = bg; const r = 40; g.beginPath(); g.roundRect ? g.roundRect(6, 14, w - 12, 100, r) : g.rect(6, 14, w - 12, 100); g.fill(); g.fillStyle = fg; g.font = `bold ${size}px Heebo,Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(text, w / 2, 66) });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(scale * w / 128 / 2, scale / 2, 1); return s;
}
export function ground(s, size = 140, rep = 16) { const g = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: grassT(rep, rep), roughness: 1 })); g.rotation.x = -PI / 2; g.receiveShadow = true; s.add(g); return g }
export function line(s, w, d, x, z) { const m = add(s, B(w, .012, d), 0xffffff, x, .006, z); m.castShadow = false; return m }
export function goal(s, z, w = 7.32, h = 2.44, face = 1) {
  const g = new THREE.Group(); g.position.z = z; if (face < 0) g.rotation.y = PI; s.add(g); const wm = mat(0xffffff, { roughness: .3 });
  add(g, C(.06, .06, h, 10), wm, -w / 2, h / 2, 0); add(g, C(.06, .06, h, 10), wm, w / 2, h / 2, 0); add(g, C(.06, .06, w, 10), wm, 0, h, 0).rotation.z = PI / 2;
  const nt = ctex(128, 128, (c, W2, H) => { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 3; for (let i = 0; i <= W2; i += 16) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, H); c.moveTo(0, i); c.lineTo(W2, i); c.stroke() } }, 7, 3);
  const nm = new THREE.MeshStandardMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, alphaTest: .2 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), nm); back.position.set(0, h / 2, -1.6); g.add(back);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w, 1.6), nm); top.rotation.x = PI / 2; top.position.set(0, h, -.8); g.add(top);
  [-1, 1].forEach(k => { const sd = new THREE.Mesh(new THREE.PlaneGeometry(1.6, h), nm); sd.rotation.y = PI / 2; sd.position.set(k * w / 2, h / 2, -.8); g.add(sd) });
  return g;
}
export function cone(s, x, z, c = 0xff7a00) { add(s, new THREE.ConeGeometry(.16, .4, 14), c, x, .2, z); add(s, B(.36, .03, .36), c, x, .015, z) }
/* crowd as instanced meshes */
export function crowd(s, { rows = 8, w = 70, z = -40, rot = 0, x = 0, y = 0, people = true, colors = [0xd62828, 0xffffff, 0xd62828, 0xf5c400, 0x1d3557], seat = 0xd62828 } = {}) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; s.add(g);
  for (let r = 0; r < rows; r++) { const st = add(g, B(w, .6, 1.2), r % 2 ? seat : 0xc41f26, 0, .3 + r * .6, -r * 1.2); st.castShadow = false; const lip = add(g, B(w, .05, .06), 0x8a1418, 0, .6 + r * .6, -r * 1.2 + .58); lip.castShadow = false }
  if (!people) return { g, jump() { } };
  const n = Math.floor(w / .7) * rows;
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.38, .5, .3), new THREE.MeshStandardMaterial({ roughness: .8 }), n);
  const hm = new THREE.InstancedMesh(new THREE.BoxGeometry(.22, .24, .22), new THREE.MeshStandardMaterial({ color: 0xd9a06a, roughness: .8 }), n);
  const m4 = new THREE.Matrix4(), col = new THREE.Color(); const base = [];
  let i = 0; for (let r = 0; r < rows; r++)for (let k = 0; k < Math.floor(w / .7); k++) {
    if (Math.random() < .12) { m4.makeScale(0, 0, 0); im.setMatrixAt(i, m4); hm.setMatrixAt(i, m4); base.push(null); i++; continue }
    const px = -w / 2 + .35 + k * .7 + (Math.random() - .5) * .15, py = .95 + r * .6, pz = -r * 1.2 + .1;
    base.push([px, py, pz, Math.random() * 6]);
    m4.makeTranslation(px, py, pz); im.setMatrixAt(i, m4); m4.makeTranslation(px, py + .38, pz); hm.setMatrixAt(i, m4);
    im.setColorAt(i, col.set(colors[Math.random() * colors.length | 0])); i++;
  }
  g.add(im); g.add(hm);
  return {
    g, jump(t, amt) {
      for (let j = 0; j < base.length; j++) {
        const b = base[j]; if (!b) continue; const y = b[1] + Math.max(0, Math.sin(t * 9 + b[3])) * amt;
        m4.makeTranslation(b[0], y, b[2]); im.setMatrixAt(j, m4); m4.makeTranslation(b[0], y + .38, b[2]); hm.setMatrixAt(j, m4)
      } im.instanceMatrix.needsUpdate = true; hm.instanceMatrix.needsUpdate = true;
    }
  };
}

/* ---------- sound ---------- */
let AC;
export function ac() { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); return AC }
export function tone(f, d, type = 'square', v = .05) { try { const a = ac(), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(a.destination); o.start(); g.gain.exponentialRampToValueAtTime(.0001, a.currentTime + d); o.stop(a.currentTime + d + .02) } catch (e) { } }
export function whistle() { tone(2200, .15, 'sine', .08); setTimeout(() => tone(2200, .35, 'sine', .08), 200) }
export function win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .12, 'triangle', .08), i * 90)) }
export function fail() { tone(220, .25, 'sawtooth', .05); setTimeout(() => tone(150, .35, 'sawtooth', .05), 220) }
export function roar(len = 1.6, vol = .3) { try { const a = ac(), n = a.sampleRate * len, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++)d[i] = (Math.random() * 2 - 1) * Math.sin(i / n * PI) * vol; const s = a.createBufferSource(), f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 800; s.buffer = b; s.connect(f); f.connect(a.destination); s.start() } catch (e) { } }
export function click() { tone(520, .04) }
export function shutter() { tone(3000, .03, 'square', .04); setTimeout(() => tone(1500, .05, 'square', .03), 40) }

/* ---------- joystick + keys ---------- */
export const input = { x: 0, y: 0, keys: {} };
addEventListener('keydown', e => { input.keys[e.key] = 1 });
addEventListener('keyup', e => { input.keys[e.key] = 0 });
export function readMove() {
  let x = input.x, y = input.y; const k = input.keys;
  if (k.ArrowLeft || k.a) x = -1; if (k.ArrowRight || k.d) x = 1; if (k.ArrowUp || k.w) y = -1; if (k.ArrowDown || k.s) y = 1;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l } return { x, y, m: Math.min(1, l) };
}
export function joystick(parent) {
  const pad = document.createElement('div'); pad.className = 'joy'; pad.innerHTML = '<div class="knob"></div>'; parent.appendChild(pad);
  const knob = pad.firstChild; let id = null, cx = 0, cy = 0;
  const R0 = 46;
  const set = (x, y) => { const l = Math.hypot(x, y), k = l > R0 ? R0 / l : 1; x *= k; y *= k; knob.style.transform = `translate(${x}px,${y}px)`; input.x = x / R0; input.y = y / R0 };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; pad.setPointerCapture(id); const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; set(e.clientX - cx, e.clientY - cy) });
  pad.addEventListener('pointermove', e => { if (e.pointerId !== id) return; set(e.clientX - cx, e.clientY - cy) });
  const end = e => { if (e.pointerId !== id) return; id = null; set(0, 0) };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);
  input.x = input.y = 0;
  return pad;
}
export const DBG = { get fin() { return fin }, get bloom() { return bloom }, get comp() { return comp } };
