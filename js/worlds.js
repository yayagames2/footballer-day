import { THREE, PI, W, ac, indoor, newWorld, add, B, C, Sp, mat, light, ctex, grassT, plankT, tileT, winT, ball, label, ground, line, goal, cone, crowd } from './engine.js';
import { buildCity, BLOCKS, EDGES, NODES, SPOTS, collide } from './paris/city.js';
import { makeVoices } from './paris/voice.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { person, teammate, coachP, casual, play, once, onceAt, boneAt, CLIPS, CELEB, bend, expr, idle, runA, walkA, look, ease, turnTo, SKIN, HAIRC } from './chars.js';

export const sitY = h => h - .45;
export const CFG = { team: 'הפועל גדרה' };
export function emojiSprite(e, size = 1) { const t = ctex(128, 128, g => { g.font = '100px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, 64, 70) }); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(size, size, 1); return s }
function room(s, { floor, wall, w = 10, d = 10, h = 4 }) {
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(floor)); fl.rotation.x = -PI / 2; fl.receiveShadow = true; s.add(fl);
  add(s, B(w, h, .1), wall, 0, h / 2, -d / 2 + 1.95).receiveShadow = true;
  add(s, B(.1, h, d), wall, -w / 2 + 1.95, h / 2, 0).receiveShadow = true;
}

/* ---------- title / creator ---------- */
// stand the kicker so his right foot meets the ball (bx,bz) at the penalty clip's contact moment
export function placeKicker(me, bx, bz, rot) { me.rotation.y = rot; me.position.set(0, 0, 0); const f = boneAt(me, 'pen', .73, 'RightFoot'); me.position.set(bx - f.x, 0, bz - f.z + .05) }
export function wTitle(look0) {
  // cinematic loop: penalty into the top corner, keeper dives the wrong way, stadium erupts
  const w = newWorld(0x0c1630, 36); w.s.fog = new THREE.Fog(0x0c1630, 40, 120);
  const sg = new THREE.Group(); w.s.add(sg); const crs = stadiumBase(sg, true, true).crs; sg.position.z = 41.5;
  const gz = -11; goal(w.s, gz); line(w.s, 40, .08, 0, gz); line(w.s, 18, .08, 0, gz + 5.5); line(w.s, .08, 5.5, -9, gz + 2.75); line(w.s, .08, 5.5, 9, gz + 2.75);
  const kp = person({ name: '', num: 1, shirt: 0x2a9d4b, socks: 0x2a9d4b, shorts: 0x111111, gloves: 0xff7a00, skin: SKIN[3], hair: HAIRC[4], anim: 'gk' }); kp.position.set(0, 0, gz + .3); w.s.add(kp);
  const me = person(look0); w.s.add(me); placeKicker(me, 0, 0, PI + .3); play(me, 'idle', 0);
  const bl = ball(w.s, 0, .11, 0); const CY = 5.2; let cyc = -1, side = 1;
  const shots = [[2.95, 2.05], [-2.9, 2.0], [2.7, .5]];
  w.u = (dt, t) => {
    const c = t % CY, n = Math.floor(t / CY);
    if (n !== cyc) { cyc = n; side = n % 2 ? -1 : 1; bl.position.set(0, .11, 0); kp.position.x = 0; kp.scale.x = 1; play(kp, 'gk', .2); placeKicker(me, 0, 0, PI + .3 * side); play(me, 'idle', 0); onceAt(me, 'pen', 0, 'idle'); w.o.dv = w.o.cel = 0 }
    const [tx, ty] = shots[n % 3]; const gx = tx * side;
    if (c > .73) { const bs = Math.min(1, (c - .73) / .5); if (bs < 1) { bl.position.set(gx * bs, .11 + (ty - .11) * bs + Math.sin(bs * PI) * .35, gz * bs); bl.rotation.x -= dt * 16 } else { const e = Math.min(1, (c - 1.23) / .35); bl.position.set(gx * (1 - e * .1), Math.max(.11, ty - e * ty), gz - .4 - e * .9) } }
    if (c > .8 && !w.o.dv) { w.o.dv = 1; kp.scale.x = -Math.sign(gx); onceAt(kp, 'dive', 1.0, 'gk') }
    if (c > .8) kp.position.x = Math.max(-1.6, Math.min(1.6, kp.position.x - Math.sign(gx) * dt * 2.2));
    if (c > 1.35 && !w.o.cel) { w.o.cel = 1; me.rotation.y = side > 0 ? -.4 : .4; play(me, ['rumba', 'breakdance', 'dance2', 'cartwheel', 'jump', 'kipup'][n % 6], .3) }
    if (c > 1.35) crs.forEach(q => q.jump(t, .35)); else crs.forEach(q => q.jump(t, .06));
    // camera: low behind the kicker, then follows the ball to the net, then swings round to the celebration
    const a = c < .9 ? 0 : Math.min(1, (c - .9) / 1.2), b = c < 2.6 ? 0 : Math.min(1, (c - 2.6) / 1.6);
    const cp = new THREE.Vector3(.6 * side + Math.sin(t * .3) * .3, 1.2 + a * .6, 3.2 - a * 6.5).lerp(new THREE.Vector3(2.8 * side, 1.6, -2.6), b);
    const lt = new THREE.Vector3(0, .9, gz).lerp(new THREE.Vector3(me.position.x, 1.1, me.position.z), b);
    if (c < 2.6) { w.c.position.lerp(cp, Math.min(1, dt * 4)); w.c.lookAt(lt) }
    else { const e = Math.min(1, (c - 2.6) / 2.6); const ang = (side > 0 ? -.5 : .5) + e * .9 * side; w.c.position.set(me.position.x + Math.sin(ang) * 3.4, 1.3 + e * .4, me.position.z + Math.cos(ang) * 3.4); w.c.lookAt(me.position.x, .95, me.position.z) } // hard cut to the celebration
  };
  return w;
}
export function wCreator(lk) {
  const w = newWorld(0x14243f, 40);
  light(w.s, { hemi: [0xddeeff, 0x223344, .9], pos: [3, 6, 6], range: 4 });
  const pod = add(w.s, C(1.1, 1.2, .2, 40), 0x2a4366, 0, .1, 0);
  const sp = new THREE.SpotLight(0xffffff, 1.2, 20, .5, .5); sp.position.set(0, 6, 3); sp.target = pod; w.s.add(sp);
  let me = null, rot = 0;
  w.o.rebuild = (o) => { if (me) { w.s.remove(me); W.chars = W.chars.filter(c => c !== me) } me = person(o); me.position.y = .2; w.s.add(me); expr(me, 'happy') };
  w.o.rebuild(lk);
  w.c.position.set(0, 1.5, 4.2); w.c.lookAt(0, 1.15, 0);
  w.u = (dt, t) => { rot += dt * .6; if (me) me.rotation.y = Math.sin(rot) * .9 + (w.o.back ? PI : 0) };
  return w;
}

/* ---------- bedroom: natural wake-up (blanket off → sit up → legs over the edge → stand) ---------- */
export function wBed(lk, night) {
  const w = newWorld(night ? 0x05081a : 0x2b2350);
  w.s.add(new THREE.HemisphereLight(night ? 0x4060c0 : 0xffd6a8, 0x302030, night ? .35 : .75));
  const sun = new THREE.DirectionalLight(night ? 0x8aa8ff : 0xffb070, night ? .6 : 1.4); sun.position.set(-1, 4, -8); sun.target.position.set(.5, 0, 0); w.s.add(sun.target); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const k = sun.shadow.camera; k.left = k.bottom = -6; k.right = k.top = 6; w.s.add(sun);
  const lampL = new THREE.PointLight(0xffc27a, night ? .7 : .25, 6); lampL.position.set(-1.25, 1.3, -2.2); w.s.add(lampL);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ map: plankT() })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  const wallM = mat(night ? 0x2a3360 : 0x8fa8d8);
  add(w.s, B(10, 4, .1), wallM, 0, 2, -3.05); add(w.s, B(.1, 4, 10), wallM, -3.05, 2, 0);
  add(w.s, B(10, .12, .04), 0xffffff, 0, .06, -2.99);
  add(w.s, B(1.9, 1.4, .12), 0xffffff, .9, 2.2, -3);
  const glass = add(w.s, B(1.7, 1.2, .05), night ? 0x10204a : 0xffb070, .9, 2.2, -2.95); glass.material.emissive = new THREE.Color(night ? 0x18306a : 0xff9a50); glass.material.emissiveIntensity = night ? .6 : 1;
  const curt = [-.05, .9 + .95].map((x, i) => { const c = add(w.s, B(.45, 1.7, .05), 0xd9c3a0, i ? 1.65 : .15, 2.1, -2.9); c.material.roughness = 1; c.userData.x0 = c.position.x; return c });
  if (night) { const m = add(w.s, Sp(.18), 0xffffee, 1.3, 2.45, -2.9); m.material.emissive = new THREE.Color(0xffffcc) }
  const pt = ctex(128, 180, c => { c.fillStyle = '#d62828'; c.fillRect(0, 0, 128, 180); c.fillStyle = '#ffd400'; c.fillRect(0, 130, 128, 50); c.font = '70px serif'; c.textAlign = 'center'; c.fillText('⚽', 64, 95); c.fillStyle = '#111'; c.font = 'bold 22px Heebo,Arial'; c.direction = 'rtl'; c.fillText(CFG.team, 64, 165) });
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(.8, 1.1), new THREE.MeshStandardMaterial({ map: pt })); poster.rotation.y = PI / 2; poster.position.set(-2.99, 2.1, -1.2); w.s.add(poster);
  add(w.s, B(1.5, .35, 2.3), 0x6b4226, 0, .25, -1.6); add(w.s, B(1.5, .9, .12), 0x6b4226, 0, .6, -2.78);
  add(w.s, B(1.36, .2, 2.15), 0xf4f4f4, 0, .52, -1.6);
  add(w.s, B(.8, .14, .38), 0xffffff, 0, .69, -2.45);
  // blanket: a neat static duvet (no flapping) – folded at the foot of the bed in the morning, over him at night
  const bm = mat(night ? 0x223f8a : 0x2f6fd6, { roughness: .95 });
  if (night) { const bk = add(w.s, B(1.42, .14, 1.5), bm, 0, .9, -1.1); bk.castShadow = false; add(w.s, B(1.44, .1, .18), 0xffffff, 0, .95, -1.8) }
  else { add(w.s, B(1.42, .16, .55), bm, 0, .7, -.78); add(w.s, B(1.42, .08, .5), bm, 0, .82, -.8) }
  add(w.s, B(.6, .6, .5), 0x8a5a33, -1.2, .3, -2.4); add(w.s, C(.12, .16, .35, 12), 0xffe0b0, -1.25, .78, -2.5).material.emissive = new THREE.Color(night ? 0x664422 : 0x221100);
  const clockG = new THREE.Group(); clockG.position.set(-1.05, .7, -2.25); w.s.add(clockG);
  const cb = add(clockG, C(.11, .11, .08, 24), 0xd62828); cb.rotation.x = PI / 2; const face = add(clockG, C(.09, .09, .01, 24), 0xffffff, 0, 0, .045); face.rotation.x = PI / 2;
  add(clockG, Sp(.05, 10, 8), 0xffd400, .07, .11, 0); add(clockG, Sp(.05, 10, 8), 0xffd400, -.07, .11, 0);
  add(w.s, new THREE.CylinderGeometry(.9, .9, .02, 30), 0xd62828, 1.6, .01, .4).castShadow = false;
  add(w.s, B(.9, 1.8, .5), 0xeeeeee, 2.6, .9, -2.7); add(w.s, C(.25, .2, .3, 12), 0xa0522d, 2.5, .15, .9); add(w.s, Sp(.35, 10, 8), 0x2d8a3e, 2.5, .55, .9);
  const me = person(lk); w.s.add(me);
  w.o = { up: 0, upT: 0, shake: !night, me, night, stood: 0 };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
  const v = new THREE.Vector3();
  if (night) { me.rotation.set(-PI / 2, 0, 0); me.position.set(0, .7, -.47); play(me, 'idle', 0) }
  else { me.userData.sit = true; me.rotation.set(0, PI / 2, 0); me.position.set(.62, sitY(.64), -1.45); play(me, 'sitIdle', 0); const sa = me.userData.acts.sitIdle; sa.time = .5; sa.timeScale = 0; me.userData.freeze = true } // frozen calm sitting pose – no looking around // sleepy, sitting on the bed edge
  const fade = document.createElement('div'); fade.style.cssText = 'position:absolute;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .35s;z-index:3'; document.getElementById('scene').appendChild(fade);
  const sun0 = sun.intensity;
  w.c.position.set(2.7, 1.7, .9); w.c.lookAt(.6, .95, -1.45);
  w.u = (dt, t) => {
    const o = w.o; if (W.o !== o) { fade.remove(); return } o.up += (o.upT - o.up) * Math.min(1, dt * 3); const u = o.up;
    clockG.rotation.z = o.shake && !o.stood ? Math.sin(t * 50) * .25 : 0;
    if (night) { w.c.position.set(2.5, 2.3, 1.6); w.c.lookAt(0, .8, -1.5); return }
    // waking up: curtains slide open, the room brightens, his head lifts
    curt.forEach((c, i) => c.position.x = c.userData.x0 + (i ? 1 : -1) * sm(.1, .8, u) * .5);
    sun.intensity = sun0 * (.6 + .6 * sm(0, 1, u));
    if (!o.stood) {
      const drowsy = ease(me, 'drz', 1 - sm(.2, .9, u), dt, 3); bend(me, { Head: [.55 * drowsy, 0, 0], Neck: [.2 * drowsy, 0, 0], Spine2: [Math.sin(t * 1.6) * .015, 0, 0] });
      if (u > .985 && !o.fading) { o.fading = 1; fade.style.opacity = 1; setTimeout(() => { if (W.o !== o) return; o.stood = 1; me.userData.sit = false; me.userData.freeze = false; me.rotation.set(0, .75, 0); me.position.set(1.25, 0, -.85); onceAt(me, 'sigh', 0, 'idle'); fade.style.opacity = 0; setTimeout(() => fade.remove(), 600) }, 380) }
      w.c.position.lerp(v.set(2.5 - u * .5, 1.65, .85 - u * .3), Math.min(1, dt * 2)); w.c.lookAt(.6, .95, -1.45);
    } else { w.c.position.lerp(v.set(3.1, 1.75, 1.9), Math.min(1, dt * 3)); w.c.lookAt(1.15, 1.2, -.85) }
  };
  indoor(w, night ? .1 : .38);
  return w;
}

/* ---------- kitchen (breakfast + coffee) ---------- */
export function wKitchen(lk, own = {}) {
  const w = newWorld(0xf3e3c3, 45);
  light(w.s, { hemi: [0xfff3dd, 0x8a6a4a, .85], sun: [0xffffff, .9], pos: [3, 6, 4], range: 5 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshStandardMaterial({ map: tileT('#e8e2d6', '#c9bfae', 8) })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), new THREE.MeshStandardMaterial({ map: tileT('#ffffff', '#eef3f7', 14) })); wall.position.set(0, 2, -2.2); wall.receiveShadow = true; w.s.add(wall);
  add(w.s, B(4, .9, .9), 0x2f6f9a, 0, .45, -1.65); add(w.s, B(4.05, .06, .95), 0xeeeeee, 0, .93, -1.65); add(w.s, B(4, .8, .5), 0x2f6f9a, 0, 2.4, -1.95);
  const fr = add(w.s, B(.9, 2, .7), 0xdddddd, -2.6, 1, -1.7); add(fr, B(.04, .5, .04), 0x999999, .35, .2, .36);
  const mc = new THREE.Group(); mc.position.set(0, .96, -1.75); w.s.add(mc);
  add(mc, B(.5, .06, .45), 0x222222, 0, .03, .05); add(mc, B(.5, .75, .3), 0x2b2b2b, 0, .42, -.08); add(mc, B(.52, .1, .46), 0x1a1a1a, 0, .82, 0);
  add(mc, B(.34, .12, .18), 0x3a3a3a, 0, .62, .13); const led = add(mc, Sp(.02, 8, 6), 0xff2020, .18, .7, .08); led.material.emissive = new THREE.Color(0xff2020);
  const cup = new THREE.Group(); cup.position.set(0, 1.0, -1.57); w.s.add(cup);
  const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3, side: THREE.DoubleSide });
  add(cup, C(.075, .06, .15, 28, true), cm, 0, .075, 0); add(cup, C(.06, .06, .008, 24), cm, 0, .004, 0);
  const hd = add(cup, new THREE.TorusGeometry(.04, .012, 8, 16, PI), cm, .08, .08, 0); hd.rotation.z = -PI / 2;
  const lg = C(.068, .056, .14, 24); lg.translate(0, .07, 0);
  const liq = add(cup, lg, new THREE.MeshStandardMaterial({ color: 0x5a3311, roughness: .2 }), 0, .006, 0); liq.scale.y = .001;
  const band = add(cup, C(.08, .075, .15 * .16, 28, true), new THREE.MeshBasicMaterial({ color: 0x00d060, transparent: true, opacity: .75, side: THREE.DoubleSide }), 0, .008 + .14 * .82, 0); band.castShadow = false;
  const drip = add(w.s, C(.006, .006, .38, 6), new THREE.MeshStandardMaterial({ color: 0x5a3311 }), 0, 1.32, -1.57); drip.visible = false;
  // dining table with plate
  const tb = new THREE.Group(); tb.position.set(1.6, 0, .4); w.s.add(tb);
  add(tb, C(.7, .7, .05, 32), 0xffffff, 0, .78, 0); add(tb, C(.06, .1, .78, 10), 0x888888, 0, .39, 0);
  const plate = add(tb, C(.22, .18, .03, 28), 0xf5f5f5, 0, .82, .1);
  const foodG = new THREE.Group(); foodG.position.set(0, .95, .1); tb.add(foodG);
  const me = person(lk); me.position.set(1.15, 0, -1.0); me.rotation.y = -PI / 2 - .4; w.s.add(me);
  w.o = { fill: 0, pour: false, me, foodG, cam: 'coffee' };
  // chair + fork for a proper sit-down breakfast
  const ch = new THREE.Group(); ch.position.set(1.6, 0, 1.38); w.s.add(ch); add(ch, B(.5, .06, .5), 0x8a5a33, 0, .45, 0); add(ch, B(.5, .6, .06), 0x8a5a33, 0, .78, .24);[[-.22, -.22], [.22, -.22], [-.22, .22], [.22, .22]].forEach(([x, z]) => add(ch, B(.04, .45, .04), 0x6b4226, x, .225, z));
  const fork = new THREE.Group(); const fm = mat(0xdddddd, { metalness: .9, roughness: .2 }); add(fork, B(.012, .16, .012), fm, 0, 0, 0); add(fork, B(.03, .05, .006), fm, 0, .1, 0); fork.visible = false; w.s.add(fork); let forkOn = false;
  w.o.setFood = (list) => { foodG.clear(); list.forEach((e, i) => { const s = emojiSprite(e, .32); s.position.set((i - (list.length - 1) / 2) * .24, 0, 0); s.userData.s0 = s.scale.x; foodG.add(s) }); w.o.eatT = 0; w.o.bites = 0 };
  const stand = () => { me.userData.sit = false; me.position.set(1.15, 0, -1.0); me.rotation.y = -PI / 2 - .4; fork.visible = false };
  w.u = (dt, t) => {
    const o = w.o; liq.scale.y = Math.max(.001, Math.min(o.fill, 100) / 100); drip.visible = o.pour;
    const eating = o.cam === 'table' && o.eatGo && foodG.children.length;
    if (eating) {
      if (!me.userData.sit) { me.userData.sit = true; me.position.set(1.6, sitY(.48), 1.42); me.rotation.y = PI; play(me, 'sitIdle', 0) }
      if (!forkOn) { me.updateMatrixWorld(true); const hb = me.userData.b.RightHand; fork.visible = true; fork.position.copy(hb.getWorldPosition(new THREE.Vector3())); hb.attach(fork); fork.position.set(0, 0, 0); fork.rotation.set(0, 0, 0); fork.translateY(8); forkOn = true }
      o.eatT += dt; const cyc = (o.eatT % 2.4) / 2.4; const up = cyc < .35 ? Math.sin(cyc / .35 * PI / 2) : cyc < .55 ? 1 : cyc < .9 ? Math.cos((cyc - .55) / .35 * PI / 2) : 0;
      const a = ease(me, 'eat', up, dt, 8); bend(me, { RightForeArm: [0, 0, -1.5 * a], RightArm: [0, 0, -.15 * a], Head: [.15 * (1 - a), 0, 0], Spine: [.06 * (1 - a), 0, 0] });
      if (cyc > .4 && cyc < .45 && !o.bit) { o.bit = 1; o.bites++; foodG.children.forEach(s => { const k = Math.max(.35, 1 - o.bites * .09); s.scale.setScalar(s.userData.s0 * k) }) } if (cyc > .5) o.bit = 0;
      w.c.position.lerp(new THREE.Vector3(2.55, 1.45, -.35), Math.min(1, dt * 3)); w.c.lookAt(1.6, 1.0, 1.15);
    } else {
      if (me.userData.sit) stand();
      if (o.cam === 'coffee') { w.c.position.set(.75, 1.62, -.45); w.c.lookAt(0, 1.07, -1.57) }
      else { w.c.position.set(3.4, 2.1, 2.2); w.c.lookAt(1.3, .9, -.2) }
    }
    foodG.children.forEach((s, i) => s.position.y = Math.sin(t * 3 + i) * .02);
  };
  if (own.chef) { // private chef cooking at the stove: pan, steam, flames
    const stove = new THREE.Group(); stove.position.set(-1.3, .96, -1.65); w.s.add(stove); add(stove, B(.6, .02, .5), 0x111111, 0, 0, 0);
    const pan = add(stove, C(.16, .14, .05, 20), 0x333333, 0, .05, 0); add(stove, B(.25, .02, .03), 0x222222, .26, .06, 0);
    const food = []; for (let i = 0; i < 6; i++) food.push(add(pan, Sp(.03, 8, 6), [0xd62828, 0x2d8a3e, 0xf4a261][i % 3], Math.cos(i) * .08, .04, Math.sin(i * 1.7) * .08));
    const fl = []; for (let i = 0; i < 5; i++) { const f = add(stove, new THREE.ConeGeometry(.03, .08, 6), new THREE.MeshBasicMaterial({ color: 0x4fc3ff, transparent: true, opacity: .8 }), Math.cos(i * 1.25) * .12, -.02, Math.sin(i * 1.25) * .12); fl.push(f) }
    const steam = []; for (let i = 0; i < 6; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .35, depthWrite: false })); stove.add(s); steam.push(s) }
    const chef = person({ kind: 'casual', tint: 0xffffff, pantsTint: 0x222222, skin: SKIN[2], hair: HAIRC[4], capHat: 0xffffff }); chef.position.set(-1.3, 0, -.95); chef.rotation.y = PI; w.s.add(chef); play(chef, 'phone', 0); w.o.chef = chef;
    const bu = w.u; w.u = (dt, t) => { bu(dt, t); pan.rotation.z = Math.sin(t * 6) * .08; food.forEach((f, i) => f.position.y = .04 + Math.abs(Math.sin(t * 7 + i)) * .05); fl.forEach((f, i) => f.scale.y = .8 + Math.sin(t * 25 + i) * .3); steam.forEach((s, i) => { const k = (t * .6 + i / 6) % 1; s.position.set(Math.sin(i + t) * .05, .1 + k * .6, 0); s.material.opacity = .35 * (1 - k); s.scale.setScalar(.6 + k * 1.4) }) };
  }
  indoor(w);
  return w;
}

/* ---------- street / bus ---------- */
function bus3D() {
  const b = new THREE.Group();
  add(b, B(8, 2.4, 2.4), 0x1f8f4e, 0, 1.65, 0); add(b, B(8.02, .35, 2.42), 0xffffff, 0, .9, 0);
  const gm = new THREE.MeshStandardMaterial({ color: 0x1b2a3a, roughness: .1, metalness: .3 });
  add(b, B(7, .9, 2.44), gm, .3, 2.1, 0); add(b, B(.06, 1.6, 2.2), gm, -4.01, 1.9, 0);
  const door = add(b, B(1, 1.9, .06), 0x9fd7b5, 0, 1.4, 1.22); door.material.emissive = new THREE.Color(0x0a3a1a);
  add(b, B(8.1, .12, 2.5), 0x15703c, 0, 2.9, 0);
  const hl = new THREE.MeshStandardMaterial({ color: 0xffffcc, emissive: 0xffffaa, emissiveIntensity: 1 });
  add(b, B(.06, .2, .35), hl, -4.03, .95, .8); add(b, B(.06, .2, .35), hl, -4.03, .95, -.8);
  b.userData.wheels = [];
  [[-2.6, 1.15], [-2.6, -1.15], [2.6, 1.15], [2.6, -1.15]].forEach(([x, z]) => { const wh = add(b, C(.45, .45, .3, 20), 0x111111, x, .45, z); wh.rotation.x = PI / 2; add(wh, C(.22, .22, .32, 12), 0xbbbbbb); b.userData.wheels.push(wh) });
  return b;
}
export function wStreet(lk, rain) {
  const sky = rain ? 0x6f7f8f : 0x8fd3ff;
  const w = newWorld(sky, 55); w.s.fog = new THREE.Fog(sky, 20, 70);
  light(w.s, { pos: [6, 14, 10], range: 18, sun: [0xfff4e0, rain ? .5 : 1.15], hemi: [0xcfe8ff, 0x4a6b3a, rain ? .6 : .75] }); ground(w.s);
  const road = add(w.s, B(90, .04, 5), 0x3a3a3a, 0, .02, 1); road.castShadow = false;
  for (let x = -44; x < 45; x += 4) line(w.s, 2, .15, x, 1).position.y = .045;
  add(w.s, B(90, .18, 2.6), 0xb8b8b8, 0, .09, -2.3); add(w.s, B(90, .2, .15), 0xdddddd, 0, .1, -.98);
  const cols = ['#e9c46a', '#f4a261', '#a8dadc', '#e76f51', '#cdb4db', '#90be6d', '#f1faee'];
  for (let x = -42; x < 42; x += 4.6) { const h = 4 + Math.random() * 9; add(w.s, B(4.2, h, 4), new THREE.MeshStandardMaterial({ map: winT(cols[Math.random() * cols.length | 0], Math.round(h / 3)) }), x, h / 2, -6.2) }
  for (let x = -40; x < 40; x += 7) { if (Math.abs(x) < 3) continue; add(w.s, C(.1, .13, 1.6, 8), 0x6b4226, x + 2, .9, -2.9); add(w.s, Sp(.8, 12, 10), 0x2d8a3e, x + 2, 2.2, -2.9) }
  const st = new THREE.Group(); st.position.set(0, .18, -2.6); w.s.add(st);
  add(st, C(.05, .05, 2.4, 8), 0x555555, -1.3, 1.2, 0); add(st, C(.05, .05, 2.4, 8), 0x555555, 1.3, 1.2, 0); add(st, B(2.9, .1, 1.2), 0x2b2b2b, 0, 2.4, .3);
  add(st, B(2.6, 1.6, .04), new THREE.MeshStandardMaterial({ color: 0xaee3ff, transparent: true, opacity: .35 }), 0, 1.3, -.2);
  add(st, B(2, .08, .4), 0x8a5a33, 0, .5, .05); add(st, C(.04, .04, 2.6, 8), 0x555555, 1.8, 1.3, .6); add(st, B(.5, .5, .06), 0x1565c0, 1.8, 2.45, .6);
  const me = person(lk); me.position.set(.9, .18, -1.55); w.s.add(me);
  const zone = add(w.s, new THREE.PlaneGeometry(6, 4.6), new THREE.MeshBasicMaterial({ color: 0x00e060, transparent: true, opacity: .55 }), 0, .06, 1); zone.rotation.x = -PI / 2; zone.castShadow = false; zone.visible = false;
  [-3, 3].forEach(x => { const e = add(zone, new THREE.PlaneGeometry(.15, 4.6), new THREE.MeshBasicMaterial({ color: 0xffe000 }), x, 0, .01); e.castShadow = false });
  const bus = bus3D(); bus.position.set(40, 0, 1); w.s.add(bus);
  let drops = null;
  if (rain) { const n = 1500, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * 30; p[i * 3 + 1] = Math.random() * 12; p[i * 3 + 2] = (Math.random() - .5) * 16 + 2 } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); drops = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfe3ff, size: .06, transparent: true, opacity: .7 })); w.s.add(drops); }
  w.o = { busX: 115, zone, bus, me, board: 0 };
  w.c.position.set(0, 3.4, 14); w.c.lookAt(0, 1.4, -1);
  let last = 40;
  w.u = (dt, t) => {
    const x = (w.o.busX - 50) * .25; bus.position.x = x; const dx = x - last; last = x; bus.userData.wheels.forEach(h => h.rotation.y -= dx / .45);
    zone.material.opacity = .45 + Math.sin(t * 6) * .15;
    if (w.o.board) { w.o.board += dt; me.position.x = Math.max(0, .9 - w.o.board * 1.5); me.position.z = Math.min(.1, -1.55 + w.o.board * 2); runA(me); me.rotation.y = -.4; if (w.o.board > 1.1) me.visible = false }
    else { if (rain) { expr(me, 'sad') } }
    if (drops) { const a = drops.geometry.attributes.position; for (let i = 1; i < a.array.length; i += 3) { a.array[i] -= dt * 14; if (a.array[i] < 0) a.array[i] += 12 } a.needsUpdate = true }
  };
  return w;
}
export function wBusIn(lk, mateId = 'dani') {
  const w = newWorld(0x9fd9ff, 55);
  light(w.s, { hemi: [0xffffff, 0x887766, .9], sun: [0xffffff, .8], pos: [2, 8, -6], range: 8 });
  add(w.s, B(12, .1, 4), 0x555b66, 0, -.05, 0); add(w.s, B(12, .1, 4), 0xe8e8e8, 0, 2.6, 0);
  add(w.s, B(12, 1.1, .1), 0xf2c230, 0, .55, -1.45); add(w.s, B(12, .5, .1), 0xf2c230, 0, 2.35, -1.45);
  for (let x = -6; x <= 6; x += 2) add(w.s, B(.18, 1.1, .12), 0xf2c230, x, 1.6, -1.45);
  const out = new THREE.Group(); w.s.add(out);
  add(w.s, B(60, .1, 30), 0x777777, 0, -1.2, -16).castShadow = false;
  const cols = ['#e9c46a', '#f4a261', '#a8dadc', '#e76f51', '#cdb4db', '#90be6d'];
  for (let i = 0; i < 14; i++) { const h = 3 + Math.random() * 7; add(out, B(3, h, 3), new THREE.MeshStandardMaterial({ map: winT(cols[i % 6], Math.round(h / 3)) }), -26 + i * 4, h / 2 - 1.2, -9 - Math.random() * 3).castShadow = false }
  for (let i = 0; i < 8; i++)add(out, Sp(.9, 10, 8), 0x2d8a3e, -24 + i * 7, .4, -5).castShadow = false;
  add(w.s, B(4, .12, .6), 0x1d4fa0, 0, .5, -1.05); add(w.s, B(4, .7, .12), 0x1d4fa0, 0, .9, -1.3);
  const ym = mat(0xf5c400, { metalness: .4, roughness: .3 });
  add(w.s, C(.035, .035, 2.6, 8), ym, -2.3, 1.3, .3); add(w.s, C(.035, .035, 2.6, 8), ym, 2.3, 1.3, .3);
  add(w.s, C(.03, .03, 10, 8), ym, 0, 2.3, .4).rotation.z = PI / 2;
  const me = person(lk); me.position.set(-.55, sitY(.56), -.95); me.userData.sit = true; w.s.add(me);
  const mate = teammate(mateId); mate.position.set(.55, sitY(.56), -.95); mate.userData.sit = true; w.s.add(mate);
  w.o = { me, mate };
  w.u = (dt, t) => {
    out.children.forEach(c => { c.position.x += dt * 7; if (c.position.x > 28) c.position.x -= 56 });
    const bump = Math.sin(t * 9) * .012 + Math.sin(t * 2.3) * .01;
    w.c.position.set(Math.sin(t * .3) * .25, 1.3 + bump, 2.6); w.c.lookAt(0, 1.05, -1);
    look(mate, -.5 + Math.sin(t * .8) * .1); look(me, .45);
    mate.position.y = me.position.y = sitY(.56) + bump * .6;
  };
  return w;
}

/* ---------- home: upgraded apartment, or villa with pool/sea/yacht/car once bought ---------- */
export function wHome(lk, night = true, own = {}) {
  const villa = !!own.villa;
  const w = newWorld(night ? 0x0a1028 : 0x9fd9ff, 50);
  w.s.add(new THREE.HemisphereLight(night ? 0x8090c0 : 0xffffff, 0x403020, night ? .45 : .8));
  const key = new THREE.DirectionalLight(night ? 0xaabbee : 0xfff1dd, night ? .35 : .9); key.position.set(4, 8, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); const kc = key.shadow.camera; kc.left = kc.bottom = -8; kc.right = kc.top = 8; w.s.add(key);
  const lamp = new THREE.PointLight(0xffc27a, night ? 1.1 : .3, 9); lamp.position.set(-2.2, 1.9, .8); lamp.castShadow = true; lamp.shadow.mapSize.set(512, 512); w.s.add(lamp);
  const floorT = villa ? tileT('#eeeae4', '#e2ddd5', 6) : plankT();
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: floorT, roughness: villa ? .25 : .8 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  const wallC = villa ? 0xf4f1ea : 0xc9a27e;
  add(w.s, B(.1, 4, 14), villa ? 0xe9e4da : 0xb89470, -3.2, 2, 0);
  if (villa) {
    // glass wall with view
    [-3, -1, 1, 3, 5].forEach(x => add(w.s, B(.06, 3.6, .08), 0x222222, x, 1.8, -2.6));
    add(w.s, B(10, .1, .1), 0x222222, 1, 3.6, -2.6);
    const gl = add(w.s, B(10, 3.6, .02), new THREE.MeshStandardMaterial({ color: 0xaaddff, transparent: true, opacity: .12, roughness: .05 }), 1, 1.8, -2.6); gl.castShadow = false;
    const out = new THREE.Group(); w.s.add(out);
    const deck = add(out, B(16, .1, 6), 0xbfa27a, 1, -.04, -6); deck.castShadow = false;
    if (own.pool) { const pool = add(out, B(6, .05, 3), new THREE.MeshStandardMaterial({ color: 0x25b5ff, emissive: 0x0a5f9a, emissiveIntensity: night ? .9 : .3, roughness: .1 }), 0, .03, -5.6); pool.castShadow = false; const pl = new THREE.PointLight(0x3fc0ff, night ? 1 : .2, 6); pl.position.set(0, .4, -5.6); out.add(pl); [[-2, -4.4], [2, -4.4]].forEach(([x, z]) => { add(out, B(1.6, .15, .6), 0xffffff, x, .2, z + .4) }) }
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(200, 80), new THREE.MeshStandardMaterial({ color: night ? 0x0b2a55 : 0x1f7fd0, roughness: .2, metalness: .1 })); sea.rotation.x = -PI / 2; sea.position.set(0, -.5, -50); w.s.add(sea);
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set(-6 + i * 4.5, 0, -8.6); out.add(p); add(p, C(.1, .15, 3.2, 8), 0x8b6b4a, 0, 1.6, 0); for (let k = 0; k < 6; k++) { const lf = add(p, B(1.4, .05, .35), 0x2e8b3e, Math.cos(k) * .6, 3.2, Math.sin(k) * .6); lf.rotation.y = k; lf.rotation.z = -.4 } }
    if (own.yacht) { const y = new THREE.Group(); y.position.set(6, -.4, -24); w.s.add(y); add(y, B(10, 1.4, 3), 0xffffff, 0, .7, 0); add(y, B(6, 1.2, 2.4), 0xf2f2f2, -.5, 2, 0); add(y, B(5.8, .5, 2.42), 0x1d3557, -.5, 2.1, 0); add(y, B(3, .9, 2), 0xffffff, -1, 3, 0); add(y, C(.05, .05, 3, 6), 0xcccccc, -1, 4.6, 0); const yl = new THREE.PointLight(0xfff2cc, night ? .8 : 0, 10); yl.position.set(0, 3, 0); y.add(yl) }
    if (own.car) { const c = sportsCar(0xd62828); c.position.set(-1.6, 0, -9.5); c.rotation.y = .3; out.add(c) }
  } else {
    add(w.s, B(14, 4, .1), wallC, 0, 2, -2.6);
    // window with night city
    const cityT = ctex(256, 160, g => { g.fillStyle = night ? '#0b1230' : '#8fc8f0'; g.fillRect(0, 0, 256, 160); for (let i = 0; i < 14; i++) { const x = i * 19, h = 40 + Math.random() * 90; g.fillStyle = night ? '#141c3a' : '#9aa7b6'; g.fillRect(x, 160 - h, 17, h); for (let y = 160 - h + 5; y < 155; y += 9)for (let xx = x + 3; xx < x + 15; xx += 6) { if (Math.random() < (night ? .4 : .15)) { g.fillStyle = night ? '#ffd27a' : '#dfe8f0'; g.fillRect(xx, y, 3, 4) } } } });
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.4), new THREE.MeshBasicMaterial({ map: cityT })); win.position.set(1.6, 2.1, -2.54); w.s.add(win);
    add(w.s, B(2.4, .08, .14), 0xffffff, 1.6, 1.36, -2.5); add(w.s, B(2.4, .08, .14), 0xffffff, 1.6, 2.84, -2.5);
    [.3, 2.9].forEach(x => add(w.s, B(.5, 2.2, .06), 0x8a3b3b, x, 2.1, -2.45));
    const art = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .8), new THREE.MeshStandardMaterial({ map: ctex(220, 160, g => { g.fillStyle = '#d62828'; g.fillRect(0, 0, 220, 160); g.fillStyle = '#fff'; g.font = 'bold 90px Arial'; g.textAlign = 'center'; g.fillText(String(lk.num ?? 10), 110, 115); g.strokeStyle = '#000'; g.lineWidth = 8; g.strokeRect(0, 0, 220, 160) }) })); art.position.set(-1.4, 2.2, -2.54); w.s.add(art);
    add(w.s, B(1.6, .06, .3), 0x5a3b22, -1.6, 1.25, -2.45); add(w.s, C(.08, .05, .25, 10), 0xf5c400, -2.1, 1.41, -2.45); add(w.s, Sp(.1, 12, 10), 0xffffff, -1.5, 1.38, -2.45);
    // cosy details: bookshelf with trophies, floor lamp, plants, ceiling pendant
    const sh = new THREE.Group(); sh.position.set(-3.05, 0, -1.6); sh.rotation.y = PI / 2; w.s.add(sh); add(sh, B(1.4, 2, .35), 0x6b4a2f, 0, 1, 0);
    for (let r = 0; r < 4; r++) { add(sh, B(1.3, .04, .3), 0x8a6440, 0, .3 + r * .45, .02); for (let k = 0; k < 7; k++) { if (Math.random() < .25) continue; const bk = add(sh, B(.08 + Math.random() * .05, .3 + Math.random() * .08, .22), [0xd62828, 0x1d3557, 0xf4a261, 0x2a9d8f, 0xe9c46a, 0x555555][(k + r) % 6], -.55 + k * .16, .48 + r * .45, .02); bk.castShadow = false } }
    const cup = new THREE.Group(); cup.position.set(.35, 1.85, .02); sh.add(cup); const gm = mat(0xffcc33, { metalness: 1, roughness: .2 }); add(cup, C(.09, .04, .16, 16), gm, 0, .1, 0); add(cup, C(.05, .07, .05, 12), gm, 0, .0, 0); add(cup, B(.14, .03, .1), 0x222222, 0, -.03, 0);
    const fl2 = new THREE.Group(); fl2.position.set(2.5, 0, -2.1); w.s.add(fl2); add(fl2, C(.18, .2, .04, 16), 0x222222, 0, .02, 0); add(fl2, C(.02, .02, 1.6, 8), 0x222222, 0, .82, 0); const shade = add(fl2, C(.15, .25, .3, 18, true), new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc27a, emissiveIntensity: night ? .9 : .2, side: THREE.DoubleSide }), 0, 1.7, 0); shade.castShadow = false;
    const fll = new THREE.PointLight(0xffc27a, night ? .7 : .15, 6); fll.position.set(2.5, 1.6, -2.0); w.s.add(fll);
    [[-2.7, 1.9], [3, .9]].forEach(([x, z]) => { const pt = new THREE.Group(); pt.position.set(x, 0, z); w.s.add(pt); add(pt, C(.2, .15, .35, 14), 0xb5651d, 0, .17, 0); for (let k = 0; k < 7; k++) { const lf = add(pt, Sp(.16, 8, 6), 0x2d8a3e, Math.cos(k) * .14, .45 + (k % 3) * .14, Math.sin(k * 1.3) * .14); lf.scale.set(.7, 1.3, .7) } });
    const pend = add(w.s, C(.25, .05, .18, 20, true), new THREE.MeshStandardMaterial({ color: 0x222222, side: THREE.DoubleSide }), .8, 3.3, .3); add(w.s, C(.005, .005, .7, 4), 0x111111, .8, 3.75, .3); const bulb = add(w.s, Sp(.06, 10, 8), 0xfff6e0, .8, 3.22, .3); bulb.material.emissive = new THREE.Color(0xfff0c0); bulb.castShadow = false; pend.castShadow = false;
  }
  // living room set
  const sofaC = villa ? 0xf5f5f5 : 0x8b2e2e, sofaD = villa ? 0xe0e0e0 : 0x7a2626;
  add(w.s, B(2.4, .45, 1), sofaC, .8, .35, -.2); add(w.s, B(2.4, .8, .3), sofaC, .8, .8, -.6);
  add(w.s, B(.3, .6, 1), sofaD, -.35, .5, -.2); add(w.s, B(.3, .6, 1), sofaD, 1.95, .5, -.2);
  [[.3, 0xffd400], [1.4, villa ? 0x1d3557 : 0xffffff]].forEach(([x, c]) => { const cu = add(w.s, B(.45, .4, .15), c, x, .75, -.38); cu.rotation.x = -.2 });
  add(w.s, new THREE.CylinderGeometry(1.6, 1.6, .02, 40), villa ? 0xd8cbb0 : 0x334466, .8, .01, .9).castShadow = false;
  const big = !!own.tv;
  add(w.s, B(1.6, .5, .5), villa ? 0xffffff : 0x4a3020, -2.6, .25, -.2);
  const tvT = ctex(320, 180, c => { c.fillStyle = '#2f9a3a'; c.fillRect(0, 0, 320, 180); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#2a8c34' : '#33a540'; c.fillRect(0, i * 22.5, 320, 22.5) } c.strokeStyle = '#fff'; c.lineWidth = 3; c.strokeRect(10, 10, 300, 160); c.beginPath(); c.moveTo(160, 10); c.lineTo(160, 170); c.stroke(); c.beginPath(); c.arc(160, 90, 26, 0, PI * 2); c.stroke(); c.fillStyle = '#d62828';[[80, 60], [110, 120], [200, 80]].forEach(([x, y]) => c.fillRect(x, y, 8, 8)); c.fillStyle = '#1d3557';[[230, 110], [250, 60]].forEach(([x, y]) => c.fillRect(x, y, 8, 8)); c.fillStyle = '#000a'; c.fillRect(10, 10, 110, 22); c.fillStyle = '#fff'; c.font = 'bold 14px Arial'; c.fillText('LIVE  1 - 0', 18, 26) });
  const tv = add(w.s, B(big ? 2.6 : 1.6, big ? 1.5 : .95, .08), new THREE.MeshStandardMaterial({ map: tvT, emissive: 0xffffff, emissiveMap: tvT, emissiveIntensity: .8 }), -2.6, big ? 1.4 : 1.1, -.2); tv.rotation.y = PI / 2;
  const tvL = new THREE.PointLight(0x88ccff, night ? .6 : .1, 4); tvL.position.set(-2.2, 1.1, -.2); w.s.add(tvL);
  add(w.s, B(.9, .35, .6), villa ? 0x222222 : 0x6b4226, .8, .18, .8);
  add(w.s, C(.05, .05, .15, 10), 0xffffff, .55, .42, .8); add(w.s, B(.3, .02, .22), 0xdddddd, 1.05, .36, .85);
  // plants + floor lamp + shelf with trophies
  [[2.6, 1.6], [-2.6, 1.8]].forEach(([x, z]) => { add(w.s, C(.22, .18, .4, 12), villa ? 0xffffff : 0xa0522d, x, .2, z); for (let k = 0; k < 5; k++) { const lf = add(w.s, new THREE.ConeGeometry(.12, .9, 6), 0x2e8b3e, x + Math.cos(k * 1.3) * .12, .75, z + Math.sin(k * 1.3) * .12); lf.rotation.set(Math.sin(k) * .4, 0, Math.cos(k) * .4) } });
  add(w.s, C(.02, .02, 1.7, 8), 0x333333, -2.2, .85, .8); const sh = add(w.s, C(.12, .22, .3, 16, true), 0xfff0d0, -2.2, 1.75, .8); sh.material.emissive = new THREE.Color(night ? 0xffaa55 : 0x221100); sh.material.side = THREE.DoubleSide;
  const ph = add(w.s, B(.12, .02, .22), 0x111111, .8, .37, .8); const scr = add(ph, B(.1, .005, .19), 0x2266ff, 0, .012, 0); scr.material.emissive = new THREE.Color(0x3388ff);
  const me = person(lk); me.position.set(.8, sitY(.575), -.15); me.rotation.y = -.6; me.userData.sit = true; w.s.add(me);
  w.o = { ring: false, me, phone: ph, villa };
  if (villa) { w.c.position.set(3.2, 2.1, 3.4); w.c.lookAt(-.6, 1.1, -4) } else { w.c.position.set(1.3, 1.9, 3.6); w.c.lookAt(-.3, .9, -.4) }
  w.u = (dt, t) => {
    tv.material.emissiveIntensity = .7 + Math.sin(t * 8) * .1; tvL.intensity = (night ? .5 : .1) + Math.sin(t * 7) * .1;
    if (w.o.ring) { ph.rotation.y = Math.sin(t * 45) * .15; ph.position.y = .37 + Math.abs(Math.sin(t * 30)) * .02; scr.material.emissiveIntensity = 1 + Math.sin(t * 10) }
    if (w.o.phoneMode) { ph.visible = false; play(me, 'phone'); me.userData.sit = false; me.position.set(.8, 0, .3); me.rotation.y = .2; w.c.position.lerp(new THREE.Vector3(.9, 1.75, 1.9), Math.min(1, dt * 3)); w.c.lookAt(.75, 1.4, .3) }
    else look(me, w.o.ring ? .6 : -.5 + Math.sin(t) * .05);
  };
  indoor(w, night ? .2 : .38);
  return w;
}
export function sportsCar(col) {
  const c = new THREE.Group(); const m = mat(col, { roughness: .25, metalness: .6 });
  add(c, B(4.2, .55, 1.9), m, 0, .55, 0); const cab = add(c, B(2, .5, 1.6), m, -.2, 1.05, 0); cab.scale.x = .9;
  add(c, B(1.9, .45, 1.62), new THREE.MeshStandardMaterial({ color: 0x111822, roughness: .05, metalness: .5 }), -.2, 1.06, 0);
  [[-1.3, .9], [-1.3, -.9], [1.35, .9], [1.35, -.9]].forEach(([x, z]) => { const wh = add(c, C(.36, .36, .28, 18), 0x111111, x, .36, z); wh.rotation.x = PI / 2; add(wh, C(.2, .2, .3, 10), 0xdddddd) });
  const hl = new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffcc }); add(c, B(.05, .12, .4), hl, 2.1, .65, .6); add(c, B(.05, .12, .4), hl, 2.1, .65, -.6);
  return c;
}
/* ---------- gym: squats / treadmill / massage / ice bath ---------- */
export function wGym(lk, kind) {
  const w = newWorld(0x2a2f3a, 48);
  w.s.add(new THREE.HemisphereLight(0xffffff, 0x334455, .75));
  [-2, 2].forEach(x => { const l = new THREE.PointLight(0xf0f6ff, .9, 12); l.position.set(x, 3.4, 1); l.castShadow = true; l.shadow.mapSize.set(512, 512); w.s.add(l) });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), mat(0x2b2b2b, { roughness: .9 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  add(w.s, B(14, 4, .1), 0x3b4a5c, 0, 2, -3); add(w.s, B(.1, 4, 14), 0x34404f, -4, 2, 0);
  const mir = add(w.s, B(5, 2, .05), new THREE.MeshStandardMaterial({ color: 0x9fb3c8, metalness: .9, roughness: .05 }), 0, 1.5, -2.92); mir.castShadow = false;
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(3, .5), new THREE.MeshBasicMaterial({ map: ctex(512, 86, g => { g.fillStyle = '#d62828'; g.fillRect(0, 0, 512, 86); g.fillStyle = '#fff'; g.font = 'bold 44px Heebo,Arial'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(CFG.team + ' – חדר כושר', 256, 58) }) })); logo.position.set(0, 3.1, -2.93); w.s.add(logo);
  // rack, dumbbells, treadmill, bench
  add(w.s, B(2.4, .1, .5), 0x111111, -3, .6, -2.2); for (let i = 0; i < 6; i++) { const d = add(w.s, C(.1, .1, .35, 10), 0x444444, -3.9 + i * .35, .72, -2.2); d.rotation.z = PI / 2 }
  const tm = new THREE.Group(); tm.position.set(2.4, 0, -1.6); w.s.add(tm); add(tm, B(.9, .2, 2), 0x222222, 0, .1, 0); const belt = add(tm, B(.7, .02, 1.8), new THREE.MeshStandardMaterial({ map: ctex(32, 128, g => { for (let y = 0; y < 128; y += 8) { g.fillStyle = y % 16 ? '#1a1a1a' : '#333'; g.fillRect(0, y, 32, 8) } }, 1, 4) }), 0, .21, 0); add(tm, B(.06, 1.2, .06), 0x555555, -.4, .8, -.9); add(tm, B(.06, 1.2, .06), 0x555555, .4, .8, -.9); add(tm, B(.9, .3, .1), 0x111111, 0, 1.4, -.9);
  const me = person(lk); w.s.add(me); w.o = { me, reps: 0, kind };
  let extra = null;
  if (kind === 'strength') {
    me.position.set(0, 0, -.4);
    idle(me); // each rep plays the real Mixamo air-squat (triggered from the mini-game)
    w.c.position.set(2.2, 1.5, 2.6); w.c.lookAt(0, 1, -.4);
  } else if (kind === 'treadmill') {
    me.position.set(2.4, .22, -1.4); me.rotation.y = PI; play(me, 'jog', 0, 1.1);
    extra = (dt, t) => { belt.material.map.offset.y -= dt * 2.5 };
    w.c.position.set(4.4, 1.7, 1.2); w.c.lookAt(2.4, 1, -1.4);
  } else if (kind === 'massage') {
    add(w.s, B(.8, .7, 2), 0xffffff, -1.2, .35, -.6); add(w.s, B(.82, .08, 2.02), 0x1d3557, -1.2, .74, -.6);
    me.position.set(-1.2, .9, .35); me.rotation.set(PI / 2, 0, PI); // face down
    const phys = person({ kind: 'woman', tint: 0xffffff, skin: SKIN[2] }); phys.position.set(-.3, 0, -.6); phys.rotation.y = -PI / 2; w.s.add(phys);
    play(phys, 'phone', 0); extra = (dt, t) => { const a = phys.userData.acts.phone; if (a) a.timeScale = .6; me.userData.b.Head && bend(me, { Head: [0, .6, 0] }) }; // calm hands-forward pose = massaging
    w.c.position.set(1.4, 2.2, 1.8); w.c.lookAt(-1, .8, -.6);
  } else {
    const tub = add(w.s, C(.75, .7, .9, 28, true), new THREE.MeshStandardMaterial({ color: 0xdddddd, side: THREE.DoubleSide, metalness: .6, roughness: .3 }), -1, .45, -.8);
    const water = add(w.s, C(.72, .72, .02, 28), new THREE.MeshStandardMaterial({ color: 0x9fe3ff, transparent: true, opacity: .75, roughness: .05 }), -1, .78, -.8); water.castShadow = false;
    for (let i = 0; i < 10; i++)add(w.s, B(.1, .1, .1), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .8 }), -1 + Math.cos(i) * .45, .8, -.8 + Math.sin(i * 1.7) * .45).rotation.set(i, i * 2, 0);
    me.position.set(-1, sitY(.25), -.8); me.userData.sit = true;
    extra = (dt, t) => { me.position.x = -1 + Math.sin(t * 40) * .006; };
    w.c.position.set(1, 1.7, 1.6); w.c.lookAt(-1, .9, -.8);
  }
  w.u = (dt, t) => { extra && extra(dt, t) };
  indoor(w);
  return w;
}
/* ---------- first-person run to training ---------- */
export function wRunFP(lk) {
  const w = newWorld(0x9fd9ff, 70); w.s.fog = new THREE.Fog(0x9fd9ff, 30, 110);
  light(w.s, { pos: [10, 20, 10], range: 30 });
  const g = new THREE.Mesh(new THREE.PlaneGeometry(60, 400), new THREE.MeshStandardMaterial({ map: grassT(8, 50) })); g.rotation.x = -PI / 2; g.position.z = -180; g.receiveShadow = true; w.s.add(g);
  const sw = add(w.s, B(3, .1, 400), 0xc9c4b8, 0, .05, -180); sw.castShadow = false;
  const road = add(w.s, B(7, .04, 400), 0x3a3a3a, 6, .02, -180); road.castShadow = false;
  const props = new THREE.Group(); w.s.add(props);
  const cols = ['#e9c46a', '#f4a261', '#a8dadc', '#e76f51', '#cdb4db', '#90be6d', '#f1faee'];
  const seg = [];
  for (let i = 0; i < 26; i++) {
    const z = -i * 8, gp = new THREE.Group(); gp.position.z = z; props.add(gp); seg.push(gp);
    const r = i % 4;
    if (r === 0 || r === 2) { const h = 5 + Math.random() * 10; add(gp, B(5, h, 6), new THREE.MeshStandardMaterial({ map: winT(cols[i % cols.length], Math.round(h / 3)) }), -7, h / 2, 0).castShadow = false }
    if (r === 1) { add(gp, C(.12, .15, 1.8, 8), 0x6b4226, -2.3, .9, 0); add(gp, Sp(1, 10, 8), 0x2d8a3e, -2.3, 2.3, 0) }
    if (r === 3) { add(gp, C(.05, .05, 4, 6), 0x555555, 1.8, 2, 0); const l = add(gp, B(.6, .15, .3), 0xffffee, 1.5, 4, 0); l.material.emissive = new THREE.Color(0x777766) }
    const h2 = 6 + Math.random() * 14; add(gp, B(6, h2, 6), new THREE.MeshStandardMaterial({ map: winT(cols[(i + 3) % cols.length], Math.round(h2 / 3)) }), 14, h2 / 2, 0).castShadow = false;
    if (i % 5 === 2) { const car = sportsCar([0x1565c0, 0xf5c400, 0xffffff, 0x2a9d4b][i % 4]); car.userData.parked = 1; car.position.set(4.3, 0, 0); car.rotation.y = PI / 2; gp.add(car) }
  }
  // finish: training ground gate
  const gate = new THREE.Group(); w.s.add(gate);
  add(gate, B(.4, 4, .4), 0xd62828, -1.8, 2, 0); add(gate, B(.4, 4, .4), 0xd62828, 1.8, 2, 0);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1), new THREE.MeshBasicMaterial({ map: ctex(512, 116, g => { g.fillStyle = '#d62828'; g.fillRect(0, 0, 512, 116); g.fillStyle = '#fff'; g.font = 'bold 46px Heebo,Arial'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(CFG.team, 256, 52); g.font = 'bold 30px Heebo,Arial'; g.fillText('מרכז אימונים', 256, 96) }), side: THREE.DoubleSide })); sign.position.set(0, 4.3, 0); gate.add(sign);
  for (let x = -12; x <= 12; x += 2) if (Math.abs(x) > 2) add(gate, C(.05, .05, 1.6, 6), 0x777777, x, .8, 0);
  goal(gate, -8, 5, 2);
  w.o = { dist: 0, total: 160, speed: 0, gate, segs: seg };
  // over-the-shoulder view: the real Mixamo player runs right in front of the camera – real arms and legs
  const armsG = new THREE.Group(); w.s.add(armsG);
  const body = person(lk || { kind: 'player' }); armsG.add(body); body.position.set(0, 0, 0); body.rotation.y = PI; idle(body); w.o.armsG = armsG; w.o.fpBody = body;
  // people on the sidewalk walking towards you – steer left/right between them
  const LN = [-.95, 0, .95]; w.o.lane = 1; w.o.px = 0; const peds = [];
  for (let i = 0; i < 7; i++) { const pp = i % 3 === 1 ? person({ kind: 'woman', tint: [0xf4a261, 0x2a9d8f, 0xe76f51][i % 3], skin: SKIN[(i + 2) % 5], hair: HAIRC[i % 4] }) : casual(i + 1); pp.position.set(LN[i % 3], 0, -14 - i * 9); pp.rotation.y = 0; walkA(pp); armsG.add(pp); pp.userData.v = .9 + Math.random() * .6; peds.push(pp) }
  w.o.peds = peds;
  w.u = (dt, t) => {
    const o = w.o; o.dist += o.speed * dt; o.speed *= Math.pow(.5, dt);
    const left = Math.max(0, o.total - o.dist);
    seg.forEach(s => { s.position.z += o.speed * dt; if (s.position.z > 12) s.position.z -= 26 * 8 });
    if (left < 60) { gate.visible = true; gate.position.z = -left } else gate.visible = false;
    const bob = Math.sin(o.dist * 2.6) * .07 * Math.min(1, o.speed / 4), sway = Math.sin(o.dist * 1.3) * .04 * Math.min(1, o.speed / 4);
    w.c.position.set(sway, 1.65 + bob, 0); w.c.lookAt(sway * .5, 1.55 + bob * .5, -10);
    if (w.o.fpBody) { const sp = o.speed, bd = w.o.fpBody; o.px += ([-.95, 0, .95][o.lane] - o.px) * Math.min(1, dt * 7); bd.position.x = o.px; bd.rotation.y = PI + ([-.95, 0, .95][o.lane] - o.px) * .5;
      sp > .8 ? runA(bd, .7 + sp / 9) : idle(bd); w.c.position.set(o.px * .7 + .55 + sway * .5, 1.8 + bob * .5, 1.35); w.c.lookAt(o.px * .5 - .05, 1.35, -8);
      o.peds.forEach(pp => { const u2 = pp.userData; pp.position.z += (sp + u2.v) * dt; if (pp.position.z > 4) { pp.position.z = -45 - Math.random() * 25; pp.position.x = [-.95, 0, .95][Math.random() * 3 | 0]; u2.hit = 0; walkA(pp) }
        if (!u2.hit && Math.abs(pp.position.z) < .55 && Math.abs(pp.position.x - o.px) < .6) { u2.hit = 1; o.speed *= .2; o.bumps = (o.bumps || 0) + 1; onceAt(pp, 'angry', 0, 'walk'); pp.position.x += pp.position.x >= o.px ? .5 : -.5; o.onBump && o.onBump() } }) }
  };
  return w;
}

/* ---------- event sets: club / hospital / living room / cafe / podcast / locker speech ---------- */
export function wSet(kind, lk, opt = {}) {
  const dark = kind === 'club', w = newWorld(dark ? 0x07061a : 0xeae4da, 48);
  w.s.add(new THREE.HemisphereLight(dark ? 0x6655aa : 0xffffff, 0x332a22, dark ? .35 : .8));
  const key = new THREE.DirectionalLight(0xfff2e0, dark ? .25 : .8); key.position.set(3, 7, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); w.s.add(key);
  const floorC = { club: 0x15132a, hospital: 0xdfe7ea, living: 0x9b7653, cafe: 0x6d4c33, podcast: 0x2b2b33, locker: 0x9aa7b3 }[kind] || 0xcccccc;
  const wallC = { club: 0x120f2a, hospital: 0xcfe6ef, living: 0xe9dcc7, cafe: 0xd9b98f, podcast: 0x23232c, locker: 0x41566f }[kind] || 0xdddddd;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), mat(floorC, { roughness: .8 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  add(w.s, B(16, 5, .1), wallC, 0, 2.5, -3.2); add(w.s, B(.1, 5, 16), wallC, -4.5, 2.5, 0); add(w.s, B(.1, 5, 16), wallC, 4.5, 2.5, 0);
  const me = person(lk); w.s.add(me); const ppl = {}; const o = { me, ppl, kind, cam: null, beat: 0 }; w.o = o;
  const P = (pp, x, z, ry, clip, sit) => { pp.position.set(x, sit ? sitY(sit) : 0, z); pp.rotation.y = ry; if (sit) pp.userData.sit = true; else play(pp, clip || 'idle', 0); w.s.add(pp); return pp };
  const sign = (txt, col, x, y, z, ry = 0, wd = 2.4) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(wd, wd / 4), new THREE.MeshBasicMaterial({ map: ctex(512, 128, g => { g.fillStyle = col; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.font = '900 60px Heebo,Arial'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(txt, 256, 86) }) })); m.position.set(x, y, z); m.rotation.y = ry; w.s.add(m); return m };
  let upd = () => { };
  if (kind === 'club') {
    sign('🎧 CLUB NIGHT', '#7b2cbf', 0, 3.2, -3.1);
    const booth = add(w.s, B(2, 1, .8), 0x222233, 0, .5, -2.4); booth.material.emissive = new THREE.Color(0x220044);
    ppl.dj = P(casual(5), 0, -2.9, 0, 'dance2');
    const lights = [0xff2fa0, 0x2fd0ff, 0xffe000, 0x7cff7c].map((c, i) => { const l = new THREE.SpotLight(c, 2.2, 14, .35, .5); l.position.set(-3 + i * 2, 4.5, 1); l.target.position.set(0, 0, 0); w.s.add(l); w.s.add(l.target); return l });
    const tiles = []; for (let x = -3; x <= 3; x++) for (let z = -2; z <= 2; z++) { const t2 = add(w.s, B(.95, .03, .95), 0x222222, x, .015, z); t2.castShadow = false; t2.material.emissive = new THREE.Color(0x000000); tiles.push(t2) }
    const dc = ['dance', 'dance2', 'rumba', 'dance', 'breakdance', 'dance2'];
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; ppl['d' + i] = P(i % 2 ? person({ kind: 'woman', tint: [0xff2fa0, 0x2fd0ff, 0xffe000][i % 3], skin: SKIN[i % 5], hair: HAIRC[i % 4] }) : casual(i), Math.cos(a) * 2.3, Math.sin(a) * 1.6, -a - PI / 2, dc[i]) }
    play(me, 'idle', 0);
    upd = (dt, t) => { lights.forEach((l, i) => { l.target.position.set(Math.sin(t * 1.3 + i * 1.7) * 3, 0, Math.cos(t * 1.1 + i) * 2) }); tiles.forEach((t2, i) => { const on = Math.sin(t * 6 + i * 1.3) > .6; t2.material.emissive.setHex(on ? [0xff2fa0, 0x2fd0ff, 0xffe000][i % 3] : 0x000000) });
      w.c.position.set(Math.sin(t * .25) * 4.2, 2.1, Math.cos(t * .25) * 4.2); w.c.lookAt(0, 1.1, 0) };
  } else if (kind === 'hospital') {
    sign('🏥 מחלקת ילדים', '#1d70b8', 0, 3, -3.1);
    add(w.s, B(1.1, .5, 2.1), 0xffffff, 1.6, .45, -1.6); add(w.s, B(1.12, .12, 2.12), 0x9fd3ff, 1.6, .72, -1.6); add(w.s, B(1.1, .7, .08), 0xb0b0b0, 1.6, .75, -2.65);
    add(w.s, C(.02, .02, 1.8, 6), 0xcccccc, 2.4, .9, -2.4); add(w.s, B(.18, .28, .06), 0xddf3ff, 2.4, 1.75, -2.4);
    [0xff2fa0, 0xffd400, 0x2fd0ff].forEach((c, i) => { add(w.s, Sp(.18, 12, 10), c, 2.2 + i * .25, 2.2 + i * .1, -2.2); add(w.s, C(.004, .004, 1.1, 4), 0xffffff, 2.2 + i * .25, 1.6, -2.2) });
    const kid = person({ kind: 'casual', tint: 0x7fd3ff, pantsTint: 0x2b3a55, skin: SKIN[1], hair: HAIRC[2] }); kid.scale.setScalar(.72); kid.rotation.y = -PI / 2; kid.position.set(1.08, .46, -1.5); kid.userData.sit = true; w.s.add(kid); ppl.kid = kid;
    ppl.mom = P(person({ kind: 'woman', tint: 0xf4a261, skin: SKIN[1], hair: HAIRC[1] }), 2.6, -.4, -PI * .7, 'idle');
    me.position.set(-3, 0, 1.2); me.rotation.y = PI / 2;
    upd = (dt, t) => { const tx = o.walkTo; if (tx) { const d = tx.clone().sub(me.position); d.y = 0; if (d.length() > .08) { me.position.addScaledVector(d.normalize(), Math.min(d.length(), dt * 1.4)); turnTo(me, Math.atan2(d.x, d.z), dt, 6); walkA(me) } else { o.walkTo = null; idle(me); turnTo(me, PI / 2, 1, 1) } }
      w.c.position.lerp(new THREE.Vector3(-1.6, 1.75, 2.6), Math.min(1, dt * 2)); w.c.lookAt(.8, 1, -1.1) };
  } else if (kind === 'living') {
    add(w.s, B(2.4, .45, .9), 0x5a4a8a, -1.2, .25, -2.3); add(w.s, B(2.4, .6, .2), 0x5a4a8a, -1.2, .65, -2.7);
    const tv = add(w.s, B(1.9, 1.1, .08), 0x111111, -1.2, 1.6, 2.9); const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1), new THREE.MeshBasicMaterial({ map: ctex(256, 144, g => { g.fillStyle = '#2f9a3a'; g.fillRect(0, 0, 256, 144); g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(10, 10, 236, 124); g.beginPath(); g.moveTo(128, 10); g.lineTo(128, 134); g.stroke(); g.beginPath(); g.arc(128, 72, 18, 0, 7); g.stroke(); g.fillStyle = '#d62828'; for (let i = 0; i < 5; i++) g.fillRect(40 + i * 18, 40 + (i % 2) * 40, 6, 6); g.fillStyle = '#1565c0'; for (let i = 0; i < 5; i++) g.fillRect(150 + i * 18, 50 + (i % 2) * 30, 6, 6) }) })); scr.position.set(-1.2, 1.6, 2.855); scr.rotation.y = PI; w.s.add(scr); o.screen = scr;
    const tb = add(w.s, C(.7, .7, .06, 30), 0xffffff, 1.5, .78, -1); add(w.s, C(.06, .1, .78, 10), 0x888888, 1.5, .39, -1);
    const cake = new THREE.Group(); cake.position.set(1.5, .81, -1); w.s.add(cake); add(cake, C(.28, .28, .18, 24), 0xf8e1c8, 0, .09, 0); add(cake, C(.29, .29, .04, 24), 0xff6fa0, 0, .2, 0);
    o.flames = []; for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; add(cake, C(.01, .01, .1, 6), [0xffd400, 0x2fd0ff, 0xff2fa0][i % 3], Math.cos(a) * .18, .27, Math.sin(a) * .18); const f = add(cake, Sp(.022, 8, 6), 0xffaa00, Math.cos(a) * .18, .34, Math.sin(a) * .18); f.material.emissive = new THREE.Color(0xff8800); f.castShadow = false; o.flames.push(f) }
    o.cake = cake; cake.visible = !!opt.cake;
    if (opt.cake) { ppl.gm = P(person({ kind: 'woman', tint: 0x8a5a9a, skin: SKIN[1], hair: HAIRC[5] }), 2.2, -1.9, -PI * .7, 'idle'); ppl.dad = P(casual(2), .7, -1.9, PI * .75, 'idle'); ppl.sis = P(person({ kind: 'woman', tint: 0x2fd0ff, skin: SKIN[1], hair: HAIRC[2] }), 2.4, -.2, -PI * .55, 'idle'); me.position.set(1.5, 0, .1); me.rotation.y = PI }
    else { me.position.set(-1.2, sitY(.5), -2.25); me.userData.sit = true; if (opt.mate) ppl.mate = P(teammate('jimmy'), -.5, -2.25, 0, null, .5) }
    if (opt.mate) { // console night: controllers in hand, a live match on the TV
      const pads = [me, ppl.mate].map(pp => { const c = new THREE.Group(); const m1 = add(c, B(.16, .03, .08), 0x111111); [-.06, .06].forEach(x => add(c, Sp(.03, 8, 6), 0x111111, x, -.01, .03)); add(c, Sp(.008, 6, 4), 0x2fd0ff, .03, .018, 0).material.emissive = new THREE.Color(0x2fd0ff); w.s.add(c); return [pp, c] });
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 144; const g = cv.getContext('2d'); const tt = new THREE.CanvasTexture(cv); tt.encoding = THREE.sRGBEncoding; o.screen.material.map = tt; o.screen.material.needsUpdate = true;
      const pl = [...Array(10)].map((_, i) => ({ x: 40 + (i % 5) * 40, y: 30 + (i * 23) % 90, t: i < 5 })); let bx = 128, by = 72, vx = 2.2, vy = 1.4; o.tvT = 0;
      o.drawTV = (dt) => { o.tvT += dt; if (o.tvT < .05) return; o.tvT = 0; bx += vx; by += vy; if (bx < 14 || bx > 242) vx *= -1; if (by < 14 || by > 130) vy *= -1;
        g.fillStyle = '#2f9a3a'; g.fillRect(0, 0, 256, 144); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#2a8c34' : '#33a540'; g.fillRect(i * 32, 0, 32, 144) } g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(8, 8, 240, 128); g.beginPath(); g.moveTo(128, 8); g.lineTo(128, 136); g.stroke(); g.beginPath(); g.arc(128, 72, 18, 0, 7); g.stroke(); g.strokeRect(8, 46, 22, 52); g.strokeRect(226, 46, 22, 52);
        pl.forEach(q => { q.x += (bx - q.x) * .03 + (Math.random() - .5) * 2; q.y += (by - q.y) * .03 + (Math.random() - .5) * 2; g.fillStyle = q.t ? '#d62828' : '#1565c0'; g.beginPath(); g.arc(q.x, q.y, 4, 0, 7); g.fill() }); g.fillStyle = '#fff'; g.beginPath(); g.arc(bx, by, 3, 0, 7); g.fill(); g.fillStyle = '#000a'; g.fillRect(90, 0, 76, 16); g.fillStyle = '#fff'; g.font = 'bold 12px Arial'; g.textAlign = 'center'; g.fillText(`${o.sc0 || 0} - ${o.sc1 || 0}`, 128, 12); tt.needsUpdate = true };
      const hold = pp => { pp.userData.extra = () => bend(pp, { RightForeArm: [0, 0, -1.0], LeftForeArm: [0, 0, 1.0], Head: [.15, 0, 0] }) }; hold(me); hold(ppl.mate);
      o.pads = pads;
    }
    upd = (dt, t) => { if (o.flames) o.flames.forEach((f, i) => f.scale.setScalar(f.visible ? .85 + Math.sin(t * 20 + i) * .15 : 1));
      if (o.drawTV) { o.drawTV(dt); o.pads.forEach(([pp, c]) => { const b = pp.userData.b; const l = b.LeftHand.getWorldPosition(new THREE.Vector3()), r = b.RightHand.getWorldPosition(new THREE.Vector3()); c.position.copy(l).add(r).multiplyScalar(.5); c.lookAt(c.position.x, c.position.y + 1, c.position.z + 2); c.rotation.z += Math.sin(t * 14) * .05 }); if (Math.floor(t / 3.5) % 2) { w.c.position.set(1.9, 1.55, -.4); w.c.lookAt(-.9, 1.0, -2.1) } else { w.c.position.set(-.2, 1.7, -1.2); w.c.lookAt(-1.2, 1.5, 2.9) } return }
      if (opt.cake) { w.c.position.set(-.3, 1.9, 2.2); w.c.lookAt(1.5, 1, -1) } else { w.c.position.set(.3, 2.3, -3.05); w.c.lookAt(-1.2, 1.1, 2.9) } };
  } else if (kind === 'cafe') {
    sign('☕ קפה בוקר', '#5a3311', 0, 3, -3.1, 0, 2);
    const win = add(w.s, B(3.5, 1.6, .05), 0x9fd9ff, 2, 1.8, -3.12); win.material.emissive = new THREE.Color(0x4a7a9a);
    add(w.s, C(.55, .55, .05, 24), 0xffffff, 0, .76, -1); add(w.s, C(.05, .08, .76, 10), 0x333333, 0, .38, -1);
    [[-.15, -1], [.18, -.95]].forEach(([x, z]) => add(w.s, C(.05, .04, .08, 14), 0xffffff, x, .82, z));
    me.position.set(0, sitY(.47), -.25); me.rotation.y = PI; me.userData.sit = true;
    ppl.other = P(opt.who === 'journalist' ? person({ kind: 'casual', tint: 0x444444, pantsTint: 0x222222, skin: SKIN[2], hair: HAIRC[3] }) : opt.who === 'agent' ? person({ kind: 'casual', tint: 0x111111, pantsTint: 0x111111, skin: SKIN[1], hair: HAIRC[3] }) : casual(3), 0, -1.75, 0, null, .47);
    [-.7, .7].forEach((x, i) => { add(w.s, B(.45, .05, .45), 0x8a5a33, 0, .45, i ? -.25 : -1.75) });
    upd = (dt, t) => { w.c.position.set(1.7, 1.55, .6); w.c.lookAt(0, 1.0, -1) };
  } else if (kind === 'podcast') {
    sign('🎙️ הפודקאסט הספורטיבי', '#d62828', 0, 2.9, -3.1, 0, 2.6);
    const neon = add(w.s, B(3, .06, .06), 0xff2fa0, 0, 2.3, -3.1); neon.material.emissive = new THREE.Color(0xff2fa0);
    add(w.s, B(2, .06, .9), 0x3a2a1a, 0, .76, -1); add(w.s, B(.1, .76, .1), 0x222222, 0, .38, -1);
    [[-.55, -1], [.55, -1]].forEach(([x, z]) => { add(w.s, C(.015, .015, .3, 6), 0x111111, x, .95, z); const m = add(w.s, C(.05, .05, .14, 12), 0x333333, x, 1.15, z); m.rotation.z = .4 });
    me.position.set(-.55, sitY(.47), -.35); me.rotation.y = PI; me.userData.sit = true;
    ppl.host = P(casual(1), .55, -.35, PI, null, .47);
    const onair = sign('ON AIR', '#c00', -2.6, 2.4, -3.1, 0, 1); o.onair = onair;
    upd = (dt, t) => { onair.material.opacity = 1; onair.visible = Math.sin(t * 3) > -.6; w.c.position.set(Math.sin(t * .2) * .4, 1.6, 1.8); w.c.lookAt(0, 1.05, -.6) };
  } else if (kind === 'locker') {
    sign(CFG.team, '#d62828', 0, 2.9, -3.1);
    for (let i = 0; i < 9; i++) add(w.s, B(.9, 2.1, .5), i % 2 ? 0xd62828 : 0xf2f2f2, -4 + i, 1.05, -2.9);
    add(w.s, B(7, .08, .5), 0x8a5a33, 0, .45, -2.2);
    ['alon', 'jimmy', 'dani', 'moshe', 'yossi'].forEach((id, i) => { ppl[id] = P(teammate(id), -2.4 + i * 1.2, -2.2, 0, null, .49) });
    if (opt.coach) ppl.coach = P(coachP(), 1.6, -.2, -PI * .6, 'idle');
    me.position.set(0, 0, .3); me.rotation.y = PI;
    upd = (dt, t) => { w.c.position.set(1.2, 1.75, 2.6); w.c.lookAt(-.2, 1.05, -1.4) };
  }
  w.u = (dt, t) => upd(dt, t);
  indoor(w);
  return w;
}
/* ---------- open-world Paris: boulevards, Haussmann blocks, cafés, a bistro, the Eiffel Tower and a party in the park ---------- */
let PCITY = null, PCARS = null;
function parisCity() {
  if (PCITY) return PCITY;
  const g = new THREE.Group(); g.userData.keep = 1;
  const R = [
    { id: 'bistro', n: 'Le Petit Bistro', em: '🍷', col: '#ff6b6b', b: 0, e: 0, t: .55, m: [] }, { id: 'cafe', n: 'Café Lumière', em: '☕', col: '#ffd8a0', b: 4, e: 1, t: .3, m: [] },
    { id: 'bakery', n: 'Boulangerie', em: '🥖', col: '#ffd400', b: 28, e: 0, t: .5, m: [] }, { id: 'mall', n: 'Galeries Mall', em: '🛍️', col: '#b88aff', b: 7, e: 0, t: .5, m: [] },
    { n: 'Crêperie Montmartre', em: '🥞', col: '#ffc0d8', b: 15, e: 0, t: .5, m: [] }, { n: 'Macaron Royal', em: '🍬', col: '#ff8ad8', b: 16, e: 0, t: .5, m: [] },
    { n: 'La Fromagerie', em: '🧀', col: '#ffe08a', b: 13, e: 2, t: .5, m: [] }, { n: 'Glaces Lune', em: '🍦', col: '#b88aff', b: 20, e: 0, t: .5, m: [] },
    { n: 'Chez Croque', em: '🥪', col: '#ffb21a', b: 11, e: 0, t: .5, m: [] }, { n: 'Bistro Le Chat', em: '🥩', col: '#ff7a5a', b: 3, e: 0, t: .5, m: [] }];
  const CI = buildCity(g, { q: 'high' }, R); try { CI.setTime(true); CI.weather(0, 0) } catch (e) { }
  const sides = BLOCKS.map(b => b.sp);
  PCITY = { g, CI, R, sides }; return PCITY;
}
function parisCars() {
  if (PCARS) return PCARS;
  PCARS = fetch('paris/cars.json').then(r => r.json()).then(j => Promise.all(Object.keys(j).map(k => { const s = atob(j[k]), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); const L = new GLTFLoader(); L.setMeshoptDecoder(MeshoptDecoder); return new Promise((ok, no) => L.parse(b.buffer, '', gl => ok(gl.scene), no)) }))).catch(e => { console.warn('cars', e); return [] });
  return PCARS;
}
export const parisCarsP = () => parisCars();
export function parisCollide(p, r) { const x = p.x, z = p.z; collide(p, r, null, true); return Math.abs(p.x - x) > 1e-3 || Math.abs(p.z - z) > 1e-3 }
const inPoly = (v, x, z) => { let c = false; for (let i = 0, j = v.length - 1; i < v.length; j = i++) { const a = v[i], b = v[j]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) c = !c } return c };

/* ---------- open-world Paris: things to do every few metres ---------- */
export const ATTR = [
  ['paint', '🎨', 'צייר רחוב – פורטרט', 0xc2185b, 'easel'], ['busker', '🎻', 'נגן רחוב', 0x6a1b9a, 'stage'], ['crepe', '🥞', 'דוכן קרפים', 0xff8fab, 'stall'],
  ['flowers', '💐', 'דוכן פרחים', 0xe91e63, 'stall'], ['kidsball', '⚽', 'כדורגל עם ילדים', 0x2e7d32, 'goal'], ['hoop', '🏀', 'מגרש כדורסל', 0xff6f00, 'hoop'],
  ['carousel', '🎠', 'קרוסלה', 0xffc107, 'carousel'], ['books', '📚', 'דוכן ספרים', 0x5d4037, 'stall'], ['cruise', '🚤', 'שייט בסן', 0x0277bd, 'pier'],
  ['mime', '🎭', 'מופע פנטומימה', 0x424242, 'stage'], ['shoot', '🎯', 'דוכן קליעה', 0xd32f2f, 'stall'], ['booth', '📸', 'תא צילום', 0x00897b, 'booth'],
  ['barber', '💈', 'מספרה – תספורת חדשה', 0x1565c0, 'stall'], ['yoga', '🧘', 'יוגה בפארק', 0x7cb342, 'mat'], ['icecream', '🍦', 'עגלת גלידה', 0xb88aff, 'stall'],
  ['skate', '🛹', 'סקייטפארק', 0x546e7a, 'ramp'], ['lotto', '🎟️', 'קיוסק לוטו', 0xfbc02d, 'stall'], ['arcade', '🕹️', 'ארקייד', 0x7b2cbf, 'booth'],
  ['souvenir', '🗼', 'חנות מזכרות', 0x0097a7, 'stall'], ['spa', '💆', 'ספא ועיסוי', 0x8d6e63, 'booth'], ['cards', '🃏', 'קלפים בבית קפה', 0x33691e, 'table'],
  ['club', '🪩', 'מועדון לילה Le Club', 0xff2fa0, 'club'], ['wish', '🪙', 'מטבע משאלה במזרקה', 0x90caf9, 'none'], ['fanmeet', '✍️', 'מפגש אוהדים', 0xd62828, 'stage'],
  ['gym', '🏋️', 'מתקני כושר', 0x455a64, 'bars'], ['chess', '♟️', 'שחמט ענק', 0x212121, 'chess']];
export function placeAttractions(w, st, ring, groundY, walkable) {
  const used = Object.values(st).map(s => [s.x, s.z]); const out = {}; const anim = [];
  const cand = SPOTS.filter(s => { const r = Math.hypot(s.x, s.z); return r > 28 && r < 175 }).sort((a, b) => Math.atan2(a.z, a.x) - Math.atan2(b.z, b.x));
  const pick = (minD) => { for (const s of cand) { if (used.some(([x, z]) => Math.hypot(x - s.x, z - s.z) < minD)) continue; used.push([s.x, s.z]); return s } return null };
  ATTR.forEach(([k, em, name, col, prop], i) => {
    let s;
    if (k === 'wish') { const a = .9; s = { x: Math.cos(a) * 9.4, z: Math.sin(a) * 9.4, nx: Math.cos(a), nz: Math.sin(a) } } else s = pick(i < 20 ? 24 : 18) || pick(12);
    if (!s) return; const x = s.x, z = s.z, y = groundY(x, z), nx = s.nx, nz = s.nz, ry = Math.atan2(-nx, -nz);
    const g = new THREE.Group(); g.position.set(x - nx * .5, y, z - nz * .5); g.rotation.y = Math.atan2(nx, nz); w.s.add(g);
    const sign = emojiSprite(em, 1.1); sign.position.set(0, 3.3, 0); g.add(sign);
    if (prop === 'stall' || prop === 'booth' || prop === 'easel') { add(g, B(2.2, 1, 1), 0xf5f0e6, 0, .5, 0); const aw = add(g, B(2.5, .1, 1.4), col, 0, 2.3, .2); aw.rotation.x = .25;[-1.1, 1.1].forEach(a => add(g, C(.04, .04, 2.3, 6), 0x333333, a, 1.15, .7)); if (prop === 'booth') add(g, B(1.4, 2.2, 1.2), col, 1.8, 1.1, -.2); if (prop === 'easel') { const ea = add(g, B(.9, 1.2, .05), 0xffffff, -1.6, 1.4, .4); ea.rotation.x = -.2 } }
    else if (prop === 'stage') { add(g, C(1.3, 1.3, .25, 20), col, 0, .12, 0); add(g, B(.5, .8, .4), 0x222222, 1.3, .4, -.6) }
    else if (prop === 'goal') { const gm = mat(0xffffff); add(g, B(.08, 1.2, .08), gm, -1.5, .6, -.6); add(g, B(.08, 1.2, .08), gm, 1.5, .6, -.6); add(g, B(3.1, .08, .08), gm, 0, 1.2, -.6); ball(g, .4, .12, .6) }
    else if (prop === 'hoop') { add(g, C(.07, .07, 3, 8), 0x555555, 0, 1.5, -.8); add(g, B(1.1, .7, .05), 0xffffff, 0, 3, -.7); const r = new THREE.Mesh(new THREE.TorusGeometry(.23, .025, 6, 16), mat(0xff5722)); r.rotation.x = PI / 2; r.position.set(0, 2.75, -.45); g.add(r); sign.position.y = 3.9 }
    else if (prop === 'carousel') { const c = new THREE.Group(); g.add(c); add(c, C(2.2, 2.2, .25, 24), 0xfff3e0, 0, .2, 0); const rf = new THREE.Mesh(new THREE.ConeGeometry(2.6, 1.2, 12), mat(col)); rf.position.y = 3; c.add(rf); for (let k2 = 0; k2 < 6; k2++) { const a = k2 / 6 * PI * 2; add(c, C(.03, .03, 2.6, 6), 0xd4af37, Math.cos(a) * 1.6, 1.5, Math.sin(a) * 1.6); const hs = emojiSprite('🐎', .7); hs.position.set(Math.cos(a) * 1.6, 1.1, Math.sin(a) * 1.6); c.add(hs) } add(c, C(.25, .25, 2.8, 10), 0xd4af37, 0, 1.6, 0); anim.push(t => c.rotation.y = t * .6); sign.position.y = 4.2 }
    else if (prop === 'pier') { add(g, B(3, .2, 2), 0x8d6e63, 0, .1, 0); const bt = add(g, B(1.4, .5, 3.4), 0xffffff, 2.4, .25, 0); add(g, B(1, .5, 1.2), 0x0277bd, 2.4, .7, -.3) }
    else if (prop === 'mat') { [-1, 0, 1].forEach(a => add(g, B(.7, .03, 1.7), [0x7cb342, 0xff7043, 0x42a5f5][a + 1], a * 1, .02, 0)) }
    else if (prop === 'ramp') { const r = add(g, B(2.6, .08, 2.2), 0x90a4ae, 0, .55, 0); r.rotation.x = -.45; add(g, B(2.6, 1, .1), 0x78909c, 0, .5, -1) }
    else if (prop === 'table') { add(g, C(.45, .45, .04, 16), 0x2e7d32, 0, .76, 0); add(g, C(.04, .06, .76, 8), 0x222222, 0, .38, 0) }
    else if (prop === 'club') { add(g, B(3, 3, .3), 0x111111, 0, 1.5, -.8); const n = add(g, B(2.6, .5, .1), col, 0, 2.6, -.6); n.material.emissive = new THREE.Color(col); n.material.emissiveIntensity = 1.4; add(g, C(.03, .03, 1, 6), 0xd4af37, -1, .5, .3); add(g, C(.03, .03, 1, 6), 0xd4af37, 1, .5, .3); add(g, B(2, .05, .05), 0xb71c1c, 0, .9, .3) }
    else if (prop === 'bars') { [-1, 0, 1].forEach(a => { add(g, C(.04, .04, 2.2, 6), 0x37474f, a, 1.1, -.4) }); add(g, B(2.2, .05, .05), 0x37474f, 0, 2.2, -.4) }
    else if (prop === 'chess') { const cb = add(g, B(3, .03, 3), 0xeeeeee, 0, .02, 0); for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if ((a + b) % 2) add(g, B(.75, .035, .75), 0x222222, -1.125 + a * .75, .025, -1.125 + b * .75); [[-1.1, .5, 0xffffff], [.4, -.4, 0x111111]].forEach(([a, b, c2]) => add(g, C(.18, .25, .8, 10), c2, a, .4, b)) }
    const rx = x + nx * 1.6, rz = z + nz * 1.6; ring('a:' + k, rx, rz, em + ' ' + name, col, { out: [rx + nx * 1.2, rz + nz * 1.2], n: [nx, nz], g, prop });
    out[k] = st['a:' + k];
  });
  return { out, anim };
}
export function dogModel() {
  const g = new THREE.Group(), fur = mat(0x8d5a2b), dk = mat(0x3e2723);
  const body = add(g, B(.34, .3, .75), fur, 0, .45, 0); const head = add(g, B(.28, .26, .3), fur, 0, .68, .45); add(g, B(.14, .1, .14), dk, 0, .62, .64);
  [-.1, .1].forEach(x => { const e = add(g, B(.07, .14, .04), dk, x, .84, .42); e.rotation.z = x * 2 }); const tail = add(g, B(.05, .05, .3), fur, 0, .62, -.45); tail.rotation.x = .7;
  const legs = [[-.11, .25], [.11, .25], [-.11, -.25], [.11, -.25]].map(([x, z]) => { const l = new THREE.Group(); l.position.set(x, .32, z); g.add(l); add(l, B(.08, .32, .08), fur, 0, -.16, 0); return l });
  g.userData.run = (t, sp) => { legs.forEach((l, i) => l.rotation.x = Math.sin(t * 14 * sp + (i % 2 ? 0 : PI) + (i > 1 ? PI / 2 : 0)) * .7 * sp); tail.rotation.y = Math.sin(t * 20) * .6; head.position.y = .68 + Math.abs(Math.sin(t * 14)) * .03 * sp };
  g.traverse(o => { if (o.isMesh) o.castShadow = true }); return g;
}
export function scooterModel(col = 0x1e88e5) {
  const g = new THREE.Group(), pm = mat(col, { metalness: .4, roughness: .35 }), dk = mat(0x1a1a1a);
  [-.62, .62].forEach(z => { const w = new THREE.Mesh(new THREE.TorusGeometry(.22, .08, 8, 16), dk); w.rotation.y = PI / 2; w.position.set(0, .3, z); g.add(w) });
  add(g, B(.34, .14, 1.1), pm, 0, .42, 0); add(g, B(.38, .28, .55), pm, 0, .62, -.28); add(g, B(.3, .1, .5), dk, 0, .8, -.28);
  const st2 = add(g, B(.12, .7, .14), pm, 0, .8, .52); st2.rotation.x = -.25; add(g, C(.025, .025, .6, 6), dk, 0, 1.14, .62).rotation.z = PI / 2;
  const hl = add(g, Sp(.08, 8, 6), 0xfff7cc, 0, 1.0, .7); hl.material.emissive = new THREE.Color(0xfff2b0);
  g.traverse(o => { if (o.isMesh) o.castShadow = true }); return g;
}
const PLINES = { bj: '👋 Bonjour', bs: '🌙 Bonsoir', cv: '🙂 Ça va', cr: '🥞 Crêpes', cf: '☕ Un petit café', at: '😱 Attention', thx: '😊 Merci' };
export function wParis(lk) {
  const P = parisCity();
  const w = newWorld(0x9cc4ee, 55); W.c.far = 1200; W.c.updateProjectionMatrix(); W.c.layers.enable(1); w.s.fog = new THREE.Fog(0xb4d0ee, 150, 640); w.s.add(P.g);
  w.envK = .35; W.envK = .35; W.bloom = .12; W.far2 = 70 * 70;
  w.s.add(new THREE.HemisphereLight(0xd8e6ff, 0x8a7a66, .75));
  const sun = light(w.s, { hemi: [0xffffff, 0x777777, 0], sun: [0xfff1dc, 1.25], pos: [20, 34, 14], range: 26, map: 2048 });
  const groundY = (x, z) => { for (let i = 0; i < BLOCKS.length; i++) { const b = BLOCKS[i]; if (Math.abs(x - b.cx) > 90 || Math.abs(z - b.cz) > 90) continue; if (inPoly(b.sp, x, z)) return .16 } return 0 };
  const tmp = { x: 0, z: 0 };
  const walkable = (x, z) => { tmp.x = x; tmp.z = z; collide(tmp, .35, null, true); return Math.abs(tmp.x - x) < 1e-3 && Math.abs(tmp.z - z) < 1e-3 };
  // stations: the city's shop fronts + a metro, a park party and the tower
  const st = {};
  const ring = (id, x, z, txt, col, extra) => { const y = groundY(x, z); const r = new THREE.Mesh(new THREE.RingGeometry(.9, 1.1, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .85, side: THREE.DoubleSide })); r.rotation.x = -PI / 2; r.position.set(x, y + .04, z); w.s.add(r); const lb = label(txt, { scale: 1.2 }); lb.position.set(x, y + 3.1, z); w.s.add(lb); st[id] = Object.assign({ x, z, r, lb, txt }, extra || {}) };
  const table = (x, z) => { const y = groundY(x, z); add(w.s, C(.42, .42, .04, 16), 0xf2f2f2, x, y + .76, z); add(w.s, C(.04, .06, .76, 8), 0x222222, x, y + .38, z) };
  const chair = (x, z, ry) => { const y = groundY(x, z); const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; w.s.add(g); add(g, B(.42, .05, .42), 0x9a6a3a, 0, .45, 0); add(g, B(.42, .5, .05), 0x9a6a3a, 0, .72, -.2); [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]].forEach(([a, b]) => add(g, C(.02, .02, .45, 5), 0x222222, a, .22, b)) };
  const TXT = { bistro: '🍷 ביסטרו – ארוחה', cafe: '☕ קפה וקרואסון', bakery: '🥖 מאפייה', mall: '🛍️ קניון' }, COL = { bistro: 0xff6b6b, cafe: 0x7cff7c, bakery: 0xffd400, mall: 0x9b7bff };
  P.R.filter(r => r.id).forEach(r => { const nx = r.nx, nz = r.nz, tx = -nz, tz = nx; const ex = { out: [r.x + nx * 1.4, r.z + nz * 1.4], n: [nx, nz] };
    if (r.id === 'bistro' || r.id === 'cafe') { for (let k = 0; k < 3; k++) { const cx = r.x + tx * (2.4 + k * 2.2) - nx * .7, cz = r.z + tz * (2.4 + k * 2.2) - nz * .7; table(cx, cz); chair(cx - tx * .62, cz - tz * .62, Math.atan2(tx, tz) + PI); chair(cx + tx * .62, cz + tz * .62, Math.atan2(tx, tz)); if (k === 0) { ex.seat = { x: cx - tx * .62, z: cz - tz * .62, ry: Math.atan2(tx, tz) }; ex.seat2 = { x: cx + tx * .62, z: cz + tz * .62, ry: Math.atan2(-tx, -tz) }; ex.tab = [cx, groundY(cx, cz), cz]; ex.cam = [cx + nx * 3.4 + tx * .4, 1.9, cz + nz * 3.4 + tz * .4] } } }
    ring(r.id, r.x, r.z, TXT[r.id], COL[r.id], ex) });
  // metro entrance on the plaza ring
  const ms = SPOTS.slice().sort((a, b) => Math.abs(Math.hypot(a.x, a.z) - 26) - Math.abs(Math.hypot(b.x, b.z) - 26))[0];
  { const metro = new THREE.Group(); metro.position.set(ms.x - ms.nx * .4, groundY(ms.x, ms.z), ms.z - ms.nz * .4); metro.rotation.y = Math.atan2(ms.nx, ms.nz); w.s.add(metro); add(metro, C(.06, .06, 3, 8), 0x2e5e3a, -1, 1.5, 0); add(metro, C(.06, .06, 3, 8), 0x2e5e3a, 1, 1.5, 0); const mt = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .6), new THREE.MeshBasicMaterial({ map: ctex(256, 64, g => { g.fillStyle = '#1e4d2b'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#f5d76e'; g.font = '900 40px Georgia,serif'; g.textAlign = 'center'; g.fillText('MÉTRO', 128, 46) }) })); mt.position.set(0, 3, .05); metro.add(mt); const glb = add(metro, Sp(.22, 10, 8), 0xff8a2a, 0, 3.5, 0); glb.material.emissive = new THREE.Color(0xff6a00) }
  ring('home', ms.x + ms.nx * .8, ms.z + ms.nz * .8, '🚇 מטרו הביתה', 0xffffff, { out: [ms.x + ms.nx * 1.6, ms.z + ms.nz * 1.6] });
  // parks: a party on the lawn, the tower in the other park
  const parks = BLOCKS.map((b, i) => [b, i]).filter(([b, i]) => b.type === 'park' && i !== 19).sort((a, b) => Math.hypot(a[0].cx, a[0].cz) - Math.hypot(b[0].cx, b[0].cz));
  const pkA = (parks[0] || [{ cx: 40, cz: 40 }])[0];
  // the city's own iron tower stands on its lawn (block 19): the selfie spot is on the pavement in front of it
  const BT = BLOCKS[19], tx = BT.cx, tz = BT.cz;
  const px = pkA.cx, pz = pkA.cz, pry = Math.atan2(-pkA.cx, -pkA.cz);
  const party = new THREE.Group(); party.position.set(px, 0, pz); party.rotation.y = pry; w.s.add(party); const booth = add(party, B(3, 1.1, 1.2), 0x1b1b2b, 0, .55, -3); booth.material.emissive = new THREE.Color(0x220044);
  [[-3, -3], [3, -3]].forEach(([x, z]) => { const sp2 = add(party, B(.9, 1.6, .7), 0x111111, x, .8, z); add(party, C(.3, .3, .05, 14), 0x333333, x, 1.1, z + .36).rotation.x = PI / 2 });
  const pls = [0xff2fa0, 0x2fd0ff, 0xffe000].map((c, i) => { const l = new THREE.PointLight(c, 1.4, 12); l.position.set(-3 + i * 3, 3.5, -1); party.add(l); return l });
  const flags = add(party, B(9, .05, .05), 0xffffff, 0, 3.2, -3.4); for (let i = 0; i < 12; i++) add(party, new THREE.ConeGeometry(.18, .35, 3), [0xff2fa0, 0x2fd0ff, 0xffe000][i % 3], -4.2 + i * .75, 3, -3.4).rotation.x = PI;
  const dj = casual(5); dj.position.set(0, 0, -3.8); party.add(dj); play(dj, 'dance2');
  const dancers = []; for (let i = 0; i < 6; i++) { const d = i % 2 ? person({ kind: 'woman', tint: [0xff2fa0, 0x2fd0ff, 0xffe000][i % 3], skin: SKIN[i % 5], hair: HAIRC[i % 4] }) : casual(i + 1); const a = i / 6 * PI * 2; d.position.set(Math.cos(a) * 2.6, 0, Math.sin(a) * 2); d.rotation.y = -a - PI / 2; party.add(d); play(d, ['dance', 'rumba', 'dance2'][i % 3]); dancers.push(d) }
  const pc = new THREE.Vector3(px, groundY(px, pz) + .1, pz), toC = new THREE.Vector3(-Math.sin(pry), 0, -Math.cos(pry));
  party.position.y = pc.y;
  ring('party', px + Math.sin(pry) * 6, pz + Math.cos(pry) * 6, '🎉 מסיבה בפארק', 0xff2fa0);
  { const L = Math.hypot(tx, tz), ux = -tx / L, uz = -tz / L; let ex = tx, ez = tz; for (let d = 18; d < 90; d += 1.5) { const x = tx + ux * d, z = tz + uz * d; if (walkable(x, z) && groundY(x, z) > .1) { ex = x; ez = z; break } } ring('eiffel', ex, ez, '📸 סלפי מול האייפל', 0x4fc3f7, { tower: [tx, tz], out: [ex, ez] }) }
  const AT = placeAttractions(w, st, ring, groundY, walkable);
  // passers-by on the pavements of every street
  const walkers = []; const EL = EDGES.map((e, i) => i).filter(i => EDGES[i].len > 30);
  const placeW = (p) => { const u = p.userData, e = EDGES[u.e], A = NODES[e.a]; const off = e.hw + 2.3, x = A.x + e.dx * u.s + (-e.dz) * off * u.sd, z = A.z + e.dz * u.s + e.dx * off * u.sd; p.position.set(x, groundY(x, z), z); p.rotation.y = Math.atan2(e.dx * u.dir, e.dz * u.dir) };
  for (let i = 0; i < 34; i++) { const wl = { kind: 'woman', tint: [0xf4a261, 0x2a9d8f, 0xe76f51, 0x8d6e63, 0xff8fab, 0x1d3557][i % 6], skin: SKIN[(i + 1) % 5], hair: HAIRC[i % 4] }; const p = i % 3 === 1 ? person(wl) : casual(2 * i + 3); if (i % 3 === 1) { p.userData.woman = 1; p.userData.look = wl } else p.userData.ci = 2 * i + 3; const u = p.userData; u.e = EL[(i * 7 + 3) % EL.length]; const e = EDGES[u.e]; u.s = NODES[e.a].rad + 4 + ((i * 13) % 10) / 10 * (e.len - NODES[e.a].rad - NODES[e.b].rad - 8); u.sd = i % 2 ? 1 : -1; u.dir = i % 4 < 2 ? 1 : -1; u.sp = .9 + (i % 5) * .12; placeW(p); walkA(p); w.s.add(p); walkers.push(p) }
  // traffic: the YAYA GO cars drive the boulevards, turning at every junction
  const cars = []; const LANES = EDGES.map((e, i) => i).filter(i => EDGES[i].hw >= 6);
  const placeC = c => { const u = c.userData, e = EDGES[u.e], A = NODES[e.a]; const dx = e.dx * u.dir, dz = e.dz * u.dir, off = 2.4; const x = A.x + e.dx * u.s + (-dz) * off, z = A.z + e.dz * u.s + dx * off; c.position.set(x, 0, z); c.rotation.y = Math.atan2(dx, dz) + (u.yaw || 0); u.fx = dx; u.fz = dz };
  parisCars().then(ms => { if (W.s !== w.s || !ms.length) return; for (let i = 0; i < 26; i++) { const src = ms[i % ms.length]; const c = src.clone(true); const bb = new THREE.Box3().setFromObject(src), sz = bb.getSize(new THREE.Vector3()); const g = new THREE.Group(); c.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); g.add(c); const L = Math.max(sz.x, sz.z), k = 4.2 / L; g.scale.setScalar(k); g.userData.yaw = sz.x > sz.z ? -PI / 2 : 0; const paint = [0xd62828, 0x1d4ed8, 0xf5c400, 0x2e7d32, 0x222222, 0xc0c4c8, 0xff8a1a, 0x7b2cbf, 0xf2f2f2, 0x00a3c4][i % 10]; c.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.material = o.material.clone(); o.material.color = new THREE.Color(paint) } }); const u = g.userData; u.e = LANES[(i * 5 + 1) % LANES.length]; const e = EDGES[u.e]; u.dir = i % 2 ? 1 : -1; u.s = NODES[e.a].rad + (i * 17 % 40) / 40 * (e.len - NODES[e.a].rad - NODES[e.b].rad); u.v = 8 + (i % 4); u.v0 = u.v; placeC(g); w.s.add(g); cars.push(g) } recycle(true) });
  const me = person(lk); const st0 = st.home;
  // keep the street around the player busy: people and cars that drift far away come back on a nearby street
  const nearEdges = (r) => { const mx = me.position.x, mz = me.position.z; return EDGES.map((e, i) => i).filter(i => { const e = EDGES[i], A = NODES[e.a], Bn = NODES[e.b]; const cx = (A.x + Bn.x) / 2, cz = (A.z + Bn.z) / 2; return e.len > 26 && Math.hypot(cx - mx, cz - mz) < r }) };
  const recycle = (all) => { const ne = nearEdges(38); if (!ne.length) return; walkers.forEach((p, k) => { const u = p.userData; if (u.talk2 || u.hold) return; if (!all && p.position.distanceTo(me.position) < 46) return; u.e = ne[(Math.random() * ne.length) | 0]; const e = EDGES[u.e]; u.s = NODES[e.a].rad + 3 + Math.random() * Math.max(1, e.len - NODES[e.a].rad - NODES[e.b].rad - 6); placeW(p) });
    const nc = nearEdges(70).filter(i => EDGES[i].hw >= 6); if (!nc.length) return; cars.forEach(c => { if (!all && c.position.distanceTo(me.position) < 110) return; const u = c.userData; u.e = nc[(Math.random() * nc.length) | 0]; const e = EDGES[u.e]; u.s = NODES[e.a].rad + Math.random() * Math.max(1, e.len - NODES[e.a].rad - NODES[e.b].rad); u.v = u.v0; placeC(c) }) };
  // people sitting at the café tables
  for (const k of ['bistro', 'cafe']) { const s = st[k]; if (!s || !s.seat) continue; const nx = s.n[0], nz = s.n[1], tx2 = -nz, tz2 = nx; for (let j = 1; j < 3; j++) for (const sd of [-1, 1]) { if (Math.random() < .2) continue; const cx = s.tab[0] + tx2 * 2.2 * j, cz = s.tab[2] + tz2 * 2.2 * j; const p = (j + sd) % 2 ? person({ kind: 'woman', tint: [0xf48fb1, 0x80cbc4, 0xffcc80, 0xb39ddb][(j * 2 + sd + 4) % 4], skin: SKIN[(j + 2) % 5], hair: HAIRC[(j + 1) % 4] }) : casual(j * 4 + (sd > 0 ? 3 : 1)); p.userData.sit = true; p.position.set(cx + tx2 * .62 * sd, groundY(cx, cz) + sitY(.47), cz + tz2 * .62 * sd); p.rotation.y = Math.atan2(-tx2 * sd, -tz2 * sd); w.s.add(p); play(p, (j + sd) % 2 ? 'sitTalk' : 'sitIdle', .2) } }
 me.position.set(st0.out[0], groundY(st0.out[0], st0.out[1]), st0.out[1]); me.rotation.y = Math.atan2(-me.position.x, -me.position.z); w.s.add(me);
  w.o = w.o || {}; Object.assign(w.o, { me, st, walkers, cars, sun, mode: 'walk', groundY, walkable, start: st0.out, party: { dj, dancers, pls, center: pc, ry: pry }, eiffel: new THREE.Vector3(tx, 0, tz), attr: AT.out });
  // street voices in French
  const vox = makeVoices({ ctx: ac(), vol: 1 }, 'paris', { mute: false }); const seen = new Set(); const bubbles = [];
  const voxC = { mode: 'play', night: false, x: 0, z: 0, fx: 0, fz: 1, near() { const Wl = [], Tl = []; for (const p of walkers) if (p.position.distanceTo(me.position) < 18) Wl.push({ x: p.position.x, z: p.position.z }); for (const k of ['cafe', 'bistro', 'bakery']) { const s = st[k]; if (s && Math.hypot(s.x - me.position.x, s.z - me.position.z) < 20) Tl.push({ ty: k === 'bakery' ? 'crepe' : 'cafe', x: s.x, z: s.z }) } return { walkers: Wl, stalls: Tl } } };
  w.o.vox = vox; w.o.voxC = voxC;
  w.u = (dt, t) => {
    const o = w.o; pls.forEach((l, i) => { l.intensity = 1 + Math.sin(t * 5 + i * 2) * .8 }); AT.anim.forEach(f => f(t));
    for (const k in st) { const s = st[k]; if (s.lb) { const d = Math.hypot(s.x - me.position.x, s.z - me.position.z); s.lb.visible = d < (k.startsWith('a:') ? 30 : 70) } }
    walkers.forEach(p => { const u = p.userData; if (u.talk2 || u.hold) return; const e = EDGES[u.e]; u.s += u.dir * u.sp * dt; if (u.s < NODES[e.a].rad + 3 || u.s > e.len - NODES[e.b].rad - 3) { u.dir *= -1; u.s = Math.max(NODES[e.a].rad + 3, Math.min(e.len - NODES[e.b].rad - 3, u.s)) } placeW(p) });
    cars.forEach(c => { const u = c.userData, e = EDGES[u.e]; u.s += u.dir * u.v * dt; const A = NODES[e.a], Bn = NODES[e.b]; if (u.s > e.len - Bn.rad * .3 || u.s < A.rad * .3) { const nd = u.dir > 0 ? e.b : e.a, N = NODES[nd]; const opts = N.edges.filter(i => i !== u.e && EDGES[i].hw >= 6); const ni = opts.length ? opts[(Math.random() * opts.length) | 0] : u.e; const ne = EDGES[ni]; if (ni === u.e) u.dir *= -1; else if (ne.a === nd) { u.e = ni; u.dir = 1; u.s = NODES[ne.a].rad * .3 + .01 } else { u.e = ni; u.dir = -1; u.s = ne.len - NODES[ne.b].rad * .3 - .01 } } placeC(c) });
    o.rc = (o.rc || 0) + dt; if (o.rc > .7) { o.rc = 0; recycle(false) }
    sun.position.set(me.position.x + 20, 34, me.position.z + 14); sun.target.position.copy(me.position);
    voxC.x = me.position.x; voxC.z = me.position.z; voxC.fx = Math.sin(me.rotation.y); voxC.fz = Math.cos(me.rotation.y); voxC.mode = o.mode === 'walk' ? 'play' : 'title';
    try { vox.tick(voxC) } catch (e) { }
    for (const v of vox.live) if (!seen.has(v)) { seen.add(v); const tx2 = PLINES[v.id]; if (tx2) { const b = label(tx2, { scale: .9 }); b.position.set(v.x, 2.6, v.z); w.s.add(b); bubbles.push([b, t + 2.2]) } }
    for (let i = bubbles.length - 1; i >= 0; i--) { const [b, te] = bubbles[i]; b.position.y += dt * .25; if (t > te) { w.s.remove(b); bubbles.splice(i, 1) } }
    if (o.camF) o.camF(dt, t);
  };
  return w;
}
/* ---------- bakery interior (modelled on a modern boulangerie: dark tiles, wood counter, glass display, track lights, line-art mural) ---------- */
export function wBakery(lk) {
  const w = newWorld(0x2b2b2b, 55);
  w.s.add(new THREE.HemisphereLight(0xfff4e6, 0x3a3530, .75));
  const key = new THREE.DirectionalLight(0xfff1e0, .55); key.position.set(6, 9, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); const kc = key.shadow.camera; kc.left = kc.bottom = -10; kc.right = kc.top = 10; w.s.add(key);
  const W2 = 14, D = 12, H = 4.2;
  // floor: large dark grey tiles
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(W2, D), new THREE.MeshStandardMaterial({ map: ctex(256, 256, g => { g.fillStyle = '#55575a'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#3f4144'; g.lineWidth = 3; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke() } for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .04})`; g.fillRect(Math.random() * 256, Math.random() * 256, 3, 3) } }, 4, 3), roughness: .35, metalness: .1 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  const ceil = add(w.s, B(W2, .1, D), 0xf2f2f2, 0, H, 0); ceil.castShadow = false;
  // walls: wood-clad left, charcoal back with door, white mural wall, windows on the right
  const wood = new THREE.MeshStandardMaterial({ map: plankT(), roughness: .7 }); wood.map.wrapS = wood.map.wrapT = THREE.RepeatWrapping; wood.map.repeat.set(3, 2); wood.map.rotation = PI / 2;
  const lw = new THREE.Mesh(new THREE.BoxGeometry(.2, H, D), wood); lw.position.set(-W2 / 2, H / 2, 0); w.s.add(lw);
  add(w.s, B(5, H, .2), 0x2e2f31, -4.5, H / 2, -D / 2);
  const mural = new THREE.Mesh(new THREE.BoxGeometry(9, H, .2), new THREE.MeshStandardMaterial({ map: ctex(1024, 480, g => {
    g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, 1024, 480); g.strokeStyle = '#1b1b1b'; g.lineWidth = 3; g.lineCap = 'round';
    const pin = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeRect(-110, -14, 220, 28); g.strokeRect(-160, -7, 50, 14); g.strokeRect(110, -7, 50, 14); for (let i = -100; i < 110; i += 20) { g.beginPath(); g.moveTo(i, -14); g.lineTo(i + 6, 14); g.stroke() } g.restore() };
    const whisk = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.strokeRect(-6, 0, 12, 70); for (let k = -3; k <= 3; k++) { g.beginPath(); g.ellipse(0, -55, 8 + Math.abs(k) * 7, 60, 0, 0, PI * 2); g.stroke() } g.restore() };
    const wheat = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 60); g.lineTo(0, -60); g.stroke(); for (let k = 0; k < 7; k++) { [-1, 1].forEach(s => { g.beginPath(); g.ellipse(s * 10, -50 + k * 14, 6, 12, s * .5, 0, PI * 2); g.stroke() }) } g.restore() };
    const croiss = (x, y) => { g.beginPath(); for (let k = 0; k < 6; k++) { g.moveTo(x - 60 + k * 22, y + 10); g.quadraticCurveTo(x - 50 + k * 22, y - 40 + Math.abs(k - 2.5) * 8, x - 38 + k * 22, y + 10) } g.stroke(); g.beginPath(); g.ellipse(x, y + 8, 72, 18, 0, 0, PI); g.stroke() };
    const spoon = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, -60, 22, 34, 0, 0, PI * 2); g.stroke(); g.strokeRect(-4, -26, 8, 110); g.restore() };
    pin(300, 150, -.5); whisk(560, 160, .4); wheat(120, 300, .3); croiss(380, 350); spoon(780, 140, -.3); wheat(900, 330, -.2); pin(720, 360, .2); whisk(200, 90, -1.1); croiss(860, 220); spoon(500, 420, 1.2);
    for (let i = 0; i < 70; i++) { g.beginPath(); g.arc(Math.random() * 1024, Math.random() * 480, 2 + Math.random() * 4, 0, PI * 2); g.stroke() }
  }), roughness: .9 })); mural.position.set(2.5, H / 2, -D / 2); w.s.add(mural);
  const door = add(w.s, B(1.1, 2.3, .08), 0x1a1a1a, 2.2, 1.15, -D / 2 + .12); add(w.s, B(.04, .5, .04), 0xb08850, 2.6, 1.1, -D / 2 + .18);
  // right side: tall shop windows with the street outside
  const winM = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, emissive: 0x9fc8ee, emissiveIntensity: .7, transparent: true, opacity: .85 });
  const rw = new THREE.Mesh(new THREE.BoxGeometry(.1, H, D), winM); rw.position.set(W2 / 2, H / 2, 0); w.s.add(rw);
  for (let z = -D / 2; z <= D / 2; z += 2.4) add(w.s, B(.18, H, .12), 0x3a3a3a, W2 / 2 - .05, H / 2, z);
  add(w.s, B(.2, .5, D), 0x3a3a3a, W2 / 2 - .05, H - .25, 0);
  // ceiling: black track lights + big pendant domes + duct
  const duct = add(w.s, C(.35, .35, W2 - 2, 20), 0xdedede, 0, H - .5, -3.6); duct.rotation.z = PI / 2; duct.material.metalness = .7; duct.material.roughness = .3;
  [[-3.5, -1.5], [2.5, 1.5]].forEach(([x, z]) => { add(w.s, B(W2 - 3, .06, .08), 0x111111, x * 0 + 1, H - .3, z); for (let i = 0; i < 7; i++) { const sx = -4.5 + i * 1.7; const sp = add(w.s, C(.07, .09, .22, 10), 0x111111, sx, H - .46, z); sp.rotation.x = .4 } });
  [[-1, 1], [1.5, 1], [4, 1], [2, -1.5]].forEach(([x, z]) => { add(w.s, C(.01, .01, .9, 4), 0x111111, x, H - .45, z); const dome = add(w.s, C(.12, .45, .3, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x1a1a1a, side: THREE.DoubleSide }), x, H - 1.05, z); const b = add(w.s, Sp(.1, 10, 8), 0xfff0c8, x, H - 1.15, z); b.material.emissive = new THREE.Color(0xffd9a0); b.castShadow = false; const pl = new THREE.PointLight(0xffd9a0, .55, 6); pl.position.set(x, H - 1.3, z); w.s.add(pl) });
  for (let i = 0; i < 6; i++) { const x = -5.8 + i * .45; add(w.s, C(.03, .03, 1.2 + (i % 3) * .3, 8), 0x111111, x, H - .7 - (i % 3) * .15, -2.6) }
  // back-left: wooden wall shelving full of packaged products + coffee station
  const shelf = new THREE.Group(); shelf.position.set(-W2 / 2 + .35, 0, -2.5); w.s.add(shelf);
  for (let r = 0; r < 4; r++) { add(shelf, B(.4, .05, 5), 0xa8774a, 0, 1.3 + r * .55, 0); for (let k = 0; k < 9; k++) { const c = [0x2b4a8a, 0x8a2b6a, 0xe0e0e0, 0x2b7a5a, 0xc04a2b][(k + r) % 5]; add(shelf, B(.25, .38, .38), c, .02, 1.52 + r * .55, -2.1 + k * .52).castShadow = false } }
  [[-2.6], [2.6]].forEach(([z]) => add(shelf, B(.4, 2.6, .05), 0x111111, .02, 2.3, z));
  // counter: wood front, black top, curved glass display with pastries
  const ctr = new THREE.Group(); ctr.position.set(-3.2, 0, .5); ctr.rotation.y = -.55; w.s.add(ctr);
  const cf = new THREE.Mesh(new THREE.BoxGeometry(.9, 1, 6.5), wood); cf.position.set(0, .5, 0); cf.castShadow = cf.receiveShadow = true; ctr.add(cf); add(ctr, B(1.1, .06, 6.6), 0x0d0d0d, -.05, 1.03, 0).material.roughness = .15;
  const glass = new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: .22, roughness: .05, metalness: .1 });
  const disp = new THREE.Mesh(new THREE.BoxGeometry(.9, .6, 3.2), glass); disp.position.set(-.05, 1.36, 1.4); ctr.add(disp); add(ctr, B(.9, .04, 3.2), 0x222222, -.05, 1.67, 1.4);
  const golden = [0xd9963a, 0xc8802e, 0xe6b45e, 0x8a4f22, 0xf2d08a];
  for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) { const p = add(ctr, k % 3 ? Sp(.07, 10, 8) : C(.08, .08, .03, 14), golden[(k + r) % 5], -.05 + (r - .5) * .35, 1.12 + r * .22, .1 + k * .3); if (k % 3) p.scale.set(1.3, .6, 1) }
  const machine = new THREE.Group(); machine.position.set(-.1, 1.06, -2.2); ctr.add(machine); add(machine, B(.5, .45, .7), 0xb8b8b8, 0, .22, 0).material.metalness = .8; add(machine, B(.15, .1, .1), 0x111111, .2, .18, -.15);
  const reg = add(ctr, B(.35, .25, .3), 0x222222, -.1, 1.2, -.8); reg.rotation.y = .3;
  const baker = person({ kind: 'casual', tint: 0x1a1a1a, pantsTint: 0x222222, skin: SKIN[1], hair: HAIRC[3], capHat: 0x1a1a1a }); baker.position.set(-4.3, 0, -.6); baker.rotation.y = PI / 2 - .55; w.s.add(baker);
  // right side: black metal shelving with boxed sweets + low wooden islands with trays of pastries
  const metal = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; w.s.add(g); [[-1, -.35], [1, -.35], [-1, .35], [1, .35]].forEach(([a, b]) => add(g, B(.04, 2, .04), 0x111111, a, 1, b)); for (let r = 0; r < 4; r++) { add(g, B(2.05, .03, .75), 0x2a2a2a, 0, .3 + r * .5, 0); for (let k = 0; k < 6; k++) add(g, B(.28, .18, .5), [0xb23a2a, 0xe8d6b0, 0x6b3b1e, 0xffffff][(k + r) % 4], -.8 + k * .32, .42 + r * .5, 0).castShadow = false } return g };
  metal(1.5, -2.4, 0); metal(4.8, -2.4, 0);
  const island = (x, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); w.s.add(g); const t = new THREE.Mesh(new THREE.BoxGeometry(2.6, .9, 1.3), wood); t.position.y = .45; t.castShadow = t.receiveShadow = true; g.add(t); add(g, B(2.7, .04, 1.4), 0x111111, 0, .92, 0); for (let i = 0; i < 4; i++) { add(g, B(.55, .05, .9), 0x777777, -.95 + i * .63, .96, 0).material.metalness = .8; for (let k = 0; k < 6; k++) add(g, Sp(.06, 8, 6), golden[(i + k) % 5], -1.1 + i * .63 + (k % 3) * .14, 1.0, -.25 + Math.floor(k / 3) * .4).scale.set(1.4, .5, 1) } for (let k = 0; k < 4; k++) add(g, B(.6, .35, .3), 0xc0552a, -1 + k * .66, .2, .6).castShadow = false; return g };
  island(4.2, 1.2); island(4.2, 3.6);
  // basket stack by the door
  const bk = new THREE.Group(); bk.position.set(5.6, 0, 5); w.s.add(bk); for (let i = 0; i < 4; i++) add(bk, C(.28, .22, .22, 12, 1, true), new THREE.MeshStandardMaterial({ color: 0xb5651d, side: THREE.DoubleSide }), 0, .11 + i * .12, 0);
  const me = person(lk); me.position.set(3, 0, 5); me.rotation.y = PI; w.s.add(me);
  // carried basket
  const cb = new THREE.Group(); const cbm = new THREE.MeshStandardMaterial({ color: 0xb5651d, side: THREE.DoubleSide }); const bowl = new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .17, 12, 1, true), cbm); cb.add(bowl); const hd = new THREE.Mesh(new THREE.TorusGeometry(.17, .012, 6, 16, PI), cbm); hd.position.y = .08; cb.add(hd); w.s.add(cb); cb.visible = false; const inBasket = new THREE.Group(); cb.add(inBasket);
  // shopping spots
  const st = {}; const spot = (id, x, z, txt, col) => { const r = new THREE.Mesh(new THREE.RingGeometry(.55, .7, 32), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .85, side: THREE.DoubleSide })); r.rotation.x = -PI / 2; r.position.set(x, .02, z); w.s.add(r); const lb = label(txt, { scale: .6 }); lb.position.set(x, 2.3, z); w.s.add(lb); st[id] = { x, z, txt } };
  spot('basket', 5.6, 4.2, '🧺 לקחת סל', 0xffd400); spot('display', -2.2, 2.6, '🥐 ויטרינת מאפים', 0xffb347); spot('bread', -5.2, -1.2, '🍞 מדף לחמים ומוצרים', 0xd9963a);
  spot('trays', 2.6, 2.4, '🧁 מגשי עוגיות ומאפינס', 0xff9de0); spot('sweets', 3.2, -1.3, '🍫 מתוקים וקופסאות', 0x9b5de5); spot('pay', -1.8, -1.2, '💳 קופה', 0x7cff7c); spot('exit', 3, 5.4, '🚪 יציאה לרחוב', 0xffffff);
  w.o = { me, st, cb, inBasket, baker, bounds: { x0: -6.4, x1: 6.4, z0: -5.4, z1: 5.6 } };
  w.o.walkable = (x, z) => { const b = w.o.bounds; if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false; if (x > 2.85 && x < 5.55 && ((z > .5 && z < 1.9) || (z > 2.9 && z < 4.3))) return false; if (z < -2 && z > -2.9 && ((x > .4 && x < 2.6) || (x > 3.7 && x < 5.9))) return false; const cx = x + 3.2, cz = z - .5, a = .55, lx = cx * Math.cos(a) - cz * Math.sin(a), lz = cx * Math.sin(a) + cz * Math.cos(a); if (Math.abs(lx) < .7 && Math.abs(lz) < 3.4) return false; if (x < -6 && z < 0.2 && z > -5.2) return false; return true };
  const cam = new THREE.Vector3(3, 3.5, 7.5);
  w.u = (dt, t) => { const o = w.o; if (cb.visible) { me.updateMatrixWorld(true); const hp = me.userData.b.LeftHand.getWorldPosition(new THREE.Vector3()); cb.position.set(hp.x, hp.y - .12, hp.z) }
    if (o.camF) return o.camF(dt, t); cam.lerp(new THREE.Vector3(me.position.x * .7, 3.5, Math.min(7.5, me.position.z + 4.8)), Math.min(1, dt * 3)); W.c.position.copy(cam); W.c.lookAt(me.position.x, 1.1, me.position.z - 1.5) };
  indoor(w, .35);
  return w;
}
/* ---------- shopping mall: two levels, glass railings, purple-lit barrel vault, stage with a truss of lights ---------- */
export function wMall(lk) {
  const w = newWorld(0x2a2140, 55);
  w.s.add(new THREE.HemisphereLight(0xffffff, 0x9a8f86, .55));
  const key = new THREE.DirectionalLight(0xffffff, .5); key.position.set(4, 18, 6); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); const kc = key.shadow.camera; kc.left = kc.bottom = -14; kc.right = kc.top = 14; w.s.add(key);
  const L = 46;
  // marble floor with a star pattern
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(30, L), new THREE.MeshStandardMaterial({ map: ctex(512, 512, g => { g.fillStyle = '#e2d8c8'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#b3a690'; g.lineWidth = 3; for (let i = 0; i <= 512; i += 128) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke() } g.strokeStyle = '#8a7a66'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(512, 512); g.moveTo(512, 0); g.lineTo(0, 512); g.stroke(); g.fillStyle = '#d9cfbf'; for (let i = 0; i < 300; i++) g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2) }, 3, 5), roughness: .25, metalness: .05 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  const signT = (txt, bg, fg = '#fff', font = '900 70px Heebo,Arial') => ctex(512, 128, g => { g.fillStyle = bg; g.fillRect(0, 0, 512, 128); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.fillText(txt, 256, 88) });
  const glassM = new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: .25, roughness: .05, metalness: .2 });
  // shop fronts (ground level and gallery level)
  const front = (side, z, y, len, name, bg, fg, glow) => { const g = new THREE.Group(); g.position.set(side * 7.2, y, z); g.rotation.y = side > 0 ? -PI / 2 : PI / 2; w.s.add(g);
    add(g, B(len, 4.4, .3), 0x2a2a2e, 0, 2.2, -.2); const win = new THREE.Mesh(new THREE.BoxGeometry(len - .6, 3, .06), glassM); win.position.set(0, 1.6, 0); g.add(win);
    const inner = add(g, B(len - .6, 3, .05), glow || 0xfff1dd, 0, 1.6, -.25); inner.material.emissive = new THREE.Color(glow || 0xfff1dd); inner.material.emissiveIntensity = .35;
    const s = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(len - .8, 4), 1), new THREE.MeshBasicMaterial({ map: signT(name, bg, fg) })); s.position.set(0, 3.7, .02); g.add(s); return g };
  const LEFT = [[14, 'YAYA GAMES', '#120c2e', '#ffd400', 0x7b5cff], [7, 'SHOE LAB', '#1b1b1b', '#fff'], [0, 'BEAUTY', '#ffffff', '#c2185b'], [-7, 'SAKURA SUSHI', '#b71c1c', '#fff', 0xffd2c4], [-14, 'TOYS', '#1565c0', '#fff']];
  const RIGHT = [[14, 'URBAN STYLE', '#1b1b1b', '#fff', 0xfff4e0], [7, 'SPORT ZONE', '#2e7d32', '#fff'], [0, 'COFFEE', '#4e342e', '#fff'], [-7, 'PHONE+', '#263238', '#4fc3f7'], [-14, 'KIDS', '#f9a825', '#fff']];
  LEFT.forEach(([z, n, bg, fg, gl]) => front(-1, z, 0, 6.6, n, bg, fg, gl)); RIGHT.forEach(([z, n, bg, fg, gl]) => front(1, z, 0, 6.6, n, bg, fg, gl));
  const UP = ['JEANS', 'BAGS', 'OPTIC', 'BOOKS', 'BEAUTY', 'WATCH', 'GIFTS', 'HOME'];
  [-1, 1].forEach(side => [14, 7, 0, -7].forEach((z, i) => { const g = front(side, z, 4.7, 6.6, UP[(i + (side > 0 ? 4 : 0)) % 8], '#ffffff', '#111', 0xfff7ea); g.position.x = side * 10.2 }));
  // gallery slabs, white fascia with small lights, glass railings
  [-1, 1].forEach(side => { const sl = add(w.s, B(4.4, .5, L), 0xffffff, side * 7.9, 4.45, 0); const fas = add(w.s, B(.12, 1.1, L), 0xffffff, side * 5.75, 3.95, 0); for (let z = -L / 2 + 1; z < L / 2; z += 1.6) { const lt = add(w.s, B(.05, .28, .12), 0xfff6d8, side * 5.68, 3.95, z); lt.material.emissive = new THREE.Color(0xffe9a8); lt.castShadow = false }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(.05, 1.05, L), glassM); rail.position.set(side * 5.8, 5.2, 0); w.s.add(rail); add(w.s, B(.08, .06, L), 0xcfd8dc, side * 5.8, 5.75, 0).material.metalness = .8;
    add(w.s, B(.3, 5, L), 0xf7f7f7, side * 12.4, 7.2, 0); for (let z = -L / 2 + 2; z < L / 2; z += 4) add(w.s, C(.06, .06, .16, 8), 0x333333, side * 6.3, 9.4, z) });
  // barrel vault: dark arches with purple uplight, glass between
  for (let z = -L / 2; z <= L / 2; z += 2) { const ar = new THREE.Mesh(new THREE.TorusGeometry(6.2, .22, 6, 32, PI), new THREE.MeshStandardMaterial({ color: 0x5a2a3a, emissive: 0x4a2a8a, emissiveIntensity: .45, roughness: .6 })); ar.position.set(0, 9.6, z); w.s.add(ar) }
  const sky = new THREE.Mesh(new THREE.CylinderGeometry(6.1, 6.1, L, 32, 1, true, -PI / 2, PI), new THREE.MeshStandardMaterial({ color: 0xbfd8ff, emissive: 0x8aa8ff, emissiveIntensity: .55, transparent: true, opacity: .55, side: THREE.DoubleSide })); sky.rotation.x = PI / 2; sky.rotation.z = PI / 2; sky.position.y = 9.6; w.s.add(sky);
  [-1, 1].forEach(s => add(w.s, B(.4, .5, L), 0xffffff, s * 6.3, 9.6, 0));
  // stage with a lighting truss, speakers and a singer
  const stage = new THREE.Group(); stage.position.set(0, 0, -16); w.s.add(stage);
  add(stage, B(8, .6, 4), 0x1b1b22, 0, .3, 0); const lip = add(stage, B(8.1, .08, .1), 0x7b5cff, 0, .62, 2); lip.material.emissive = new THREE.Color(0x7b5cff);
  const truss = mat(0xe0e0e0, { metalness: .8, roughness: .3 }); [[-3.8], [3.8]].forEach(([x]) => add(stage, B(.25, 5.2, .25), truss, x, 2.9, -1.6)); add(stage, B(7.9, .25, .25), truss, 0, 5.4, -1.6); add(stage, B(7.9, .25, .25), truss, 0, 5.4, 1);[-3.8, 3.8].forEach(x => add(stage, B(.25, .25, 2.6), truss, x, 5.4, -.3));
  const spots = []; for (let i = 0; i < 6; i++) { const x = -3 + i * 1.2; const can = add(stage, C(.12, .17, .35, 10), 0x111111, x, 5.1, 1); const c = [0x7b5cff, 0x4fc3f7, 0xff2fa0][i % 3]; const sl = new THREE.SpotLight(c, 2.2, 14, .3, .4); sl.position.set(x, 5, 1); sl.target.position.set(x * .5, 0, 3); stage.add(sl); stage.add(sl.target); const lens = add(stage, Sp(.1, 8, 6), c, x, 4.92, 1); lens.material.emissive = new THREE.Color(c); spots.push(sl) }
  [-3.6, 3.6].forEach(x => { add(stage, B(.8, 1.6, .7), 0x111111, x, 1.4, 1.2); add(stage, C(.25, .25, .05, 14), 0x333333, x, 1.7, 1.56).rotation.x = PI / 2 });
  const singer = person({ kind: 'casual', tint: 0xffffff, pantsTint: 0x111111, skin: SKIN[2], hair: HAIRC[1] }); singer.position.set(0, .6, .3); stage.add(singer); play(singer, 'dance2');
  const mic = add(stage, C(.012, .012, 1.4, 6), 0x111111, .4, 1.3, .8);
  // center kiosk + benches + plants
  const ki = new THREE.Group(); ki.position.set(0, 0, 4); w.s.add(ki); add(ki, C(1.5, 1.5, 1, 24), 0xffffff, 0, .5, 0); const kg = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, .7, 24, 1, true), glassM); kg.position.y = 1.35; ki.add(kg); const kl = add(ki, C(1.5, 1.5, .08, 24), 0x7cc7ff, 0, 1.72, 0); kl.material.emissive = new THREE.Color(0x4fa8e8);
  [[-3.5, 9], [3.5, -2], [-3.5, -6]].forEach(([x, z]) => { add(w.s, B(2, .45, .5), 0x8a6440, x, .22, z); const p = add(w.s, C(.35, .3, .6, 12), 0xffffff, x + 1.4, .3, z); add(w.s, Sp(.55, 10, 8), 0x2d8a3e, x + 1.4, .95, z) });
  // balloons arch at the entrance like a sale day
  for (let i = 0; i < 16; i++) { const a = i / 15 * PI; add(w.s, Sp(.28, 10, 8), i % 2 ? 0xd62828 : 0xffffff, -3.2 + Math.cos(a) * 0 + (i / 15) * 6.4, .3 + Math.sin(a) * 3.2, 19) }
  // shoppers
  const shoppers = []; for (let i = 0; i < 12; i++) { const p = i % 2 ? person({ kind: 'woman', tint: [0xf48fb1, 0x80cbc4, 0xffcc80, 0xb39ddb][i % 4], skin: SKIN[i % 5], hair: HAIRC[i % 4] }) : casual(i + 1); p.position.set((i % 4 - 1.5) * 2.4, 0, -18 + i * 3.2); p.userData.dir = i % 3 ? 1 : -1; p.userData.sp = .8 + Math.random() * .5; walkA(p); w.s.add(p); shoppers.push(p) }
  const crowd2 = []; for (let i = 0; i < 6; i++) { const p = i % 2 ? person({ kind: 'woman', tint: [0xff8a80, 0x82b1ff, 0xffe57f][i % 3], skin: SKIN[(i + 1) % 5], hair: HAIRC[i % 4] }) : casual(i + 4); p.position.set(-3 + i * 1.2 + (i % 2) * .3, 0, -12 - (i % 2) * 1.1); p.rotation.y = PI; play(p, ['dance', 'rumba', 'dance2'][i % 3]); w.s.add(p); crowd2.push(p) }
  const me = person(lk); me.position.set(0, 0, 18); me.rotation.y = PI; w.s.add(me);
  const st = {}; const ring = (id, x, z, txt, col) => { const r = new THREE.Mesh(new THREE.RingGeometry(.75, .95, 36), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .85, side: THREE.DoubleSide })); r.rotation.x = -PI / 2; r.position.set(x, .03, z); w.s.add(r); const lb = label(txt, { scale: .9 }); lb.position.set(x, 2.8, z); w.s.add(lb); st[id] = { x, z, txt } };
  ring('games', -5.6, 14, '🎮 YAYA GAMES', 0x7b5cff); ring('clothes', 5.6, 14, '👕 חנות בגדים', 0xffffff); ring('sushi', -5.6, -7, '🍣 מסעדת סושי', 0xff6b6b); ring('stage', 0, -11.2, '🎤 הופעה על הבמה', 0xff2fa0); ring('exit', 0, 19.5, '🚪 יציאה לרחוב', 0xffd400);
  w.o = { me, st, shoppers, crowd2, singer, spots, mode: 'walk' };
  w.o.walkable = (x, z) => x > -6.6 && x < 6.6 && z > -13.2 && z < 20 && !(Math.hypot(x, z - 4) < 1.9);
  const cam = new THREE.Vector3(0, 6, 26);
  w.u = (dt, t) => { const o = w.o;
    spots.forEach((s, i) => s.target.position.set(Math.sin(t * 1.4 + i) * 3.5, 0, 2.5 + Math.cos(t * 1.1 + i) * 1.5));
    shoppers.forEach(p => { const u = p.userData; if (u.hold) return; p.position.z += u.dir * u.sp * dt; p.rotation.y = u.dir > 0 ? 0 : PI; if (p.position.z > 18.5 || p.position.z < -11.5) u.dir *= -1 });
    if (o.camF) return o.camF(dt, t); cam.lerp(new THREE.Vector3(me.position.x * .6, 3.4, me.position.z + 6.2), Math.min(1, dt * 3)); W.c.position.copy(cam); W.c.lookAt(me.position.x * .8, 2.6, me.position.z - 6) };
  indoor(w, .16);
  return w;
}
/* ---------- inside the shops ---------- */
export function wShop(kind, lk, opt = {}) {
  const w = newWorld(kind === 'games' ? 0x120c2e : 0xf4f1ec, 55);
  w.s.add(new THREE.HemisphereLight(0xffffff, 0x8a8070, kind === 'games' ? .55 : .85)); const key = new THREE.DirectionalLight(0xffffff, .5); key.position.set(3, 8, 6); key.castShadow = true; w.s.add(key);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), mat(kind === 'games' ? 0x1b1438 : kind === 'sushi' ? 0x5a4632 : 0xe9e4dc, { roughness: .4 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  add(w.s, B(14, 5, .2), kind === 'games' ? 0x1e1648 : kind === 'sushi' ? 0xf3e6cf : 0xffffff, 0, 2.5, -5); add(w.s, B(.2, 5, 12), kind === 'games' ? 0x1e1648 : 0xf6f2ea, -7, 2.5, 0); add(w.s, B(.2, 5, 12), kind === 'games' ? 0x1e1648 : 0xf6f2ea, 7, 2.5, 0);
  const me = person(lk); me.position.set(0, 0, 2.5); me.rotation.y = PI; w.s.add(me);
  const o = { me }; w.o = o;
  if (kind === 'games') {
    const neon = add(w.s, B(6, .1, .1), 0xffd400, 0, 4.2, -4.85); neon.material.emissive = new THREE.Color(0xffd400);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.2), new THREE.MeshBasicMaterial({ map: ctex(512, 128, g => { g.fillStyle = '#120c2e'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#ffd400'; g.font = '900 76px Heebo,Arial'; g.textAlign = 'center'; g.fillText('YAYA GAMES', 256, 92) }) })); sg.position.set(0, 3.5, -4.88); w.s.add(sg);
    const games = opt.games || []; o.boxes = [];
    games.forEach((gm, i) => { const x = -4.5 + (i % 4) * 3, z = i < 4 ? -3.6 : -1; const shelf = add(w.s, B(2.2, 1.2, .8), 0x2b2060, x, .6, z); const box = new THREE.Mesh(new THREE.BoxGeometry(.9, 1.2, .14), new THREE.MeshStandardMaterial({ map: ctex(128, 170, g => { const gr = g.createLinearGradient(0, 0, 0, 170); gr.addColorStop(0, gm.c1); gr.addColorStop(1, gm.c2); g.fillStyle = gr; g.fillRect(0, 0, 128, 170); g.font = '64px serif'; g.textAlign = 'center'; g.fillText(gm.e, 64, 90); g.fillStyle = '#fff'; g.font = '900 17px Heebo,Arial'; g.fillText(gm.n, 64, 140) }) })); box.position.set(x, 1.85, z); box.rotation.y = 0; w.s.add(box); o.boxes.push(box); const scr = add(w.s, B(1.2, .7, .05), 0x000000, x, 3.1, z - .3); scr.material.emissive = new THREE.Color(gm.c1); scr.material.emissiveIntensity = .7 });
    const counter = add(w.s, B(3, 1.05, .8), 0x7b5cff, 4.5, .52, 1.8); counter.material.emissive = new THREE.Color(0x3a1c8a); counter.material.emissiveIntensity = .3;
    o.clerk = person({ kind: 'woman', tint: 0xffd400, skin: SKIN[1], hair: HAIRC[2] }); o.clerk.position.set(4.5, 0, 1); o.clerk.rotation.y = 0; w.s.add(o.clerk);
    [0x7b5cff, 0xff2fa0, 0x4fc3f7].forEach((c, i) => { const l = new THREE.PointLight(c, .8, 8); l.position.set(-4 + i * 4, 3, 0); w.s.add(l) });
  } else if (kind === 'clothes') {
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(5, 1), new THREE.MeshBasicMaterial({ map: ctex(512, 100, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 100); g.fillStyle = '#111'; g.font = '900 64px Heebo,Arial'; g.textAlign = 'center'; g.fillText('URBAN STYLE', 256, 72) }) })); sg.position.set(0, 3.8, -4.88); w.s.add(sg);
    const cols = [0xf2f2f2, 0x1b1b1b, 0x1d3557, 0x6b7a3a, 0xf5c400, 0xff8fab, 0xd62828, 0x8ecae6];
    [-4.5, -1.5, 1.5, 4.5].forEach((x, r) => { add(w.s, B(2.4, .05, .05), 0xb0b0b0, x, 2, -3.8).material.metalness = .9;[-1.1, 1.1].forEach(dx => add(w.s, C(.03, .03, 2, 6), 0xb0b0b0, x + dx, 1, -3.8)); for (let k = 0; k < 6; k++) { const sh = add(w.s, B(.32, .7, .06), cols[(k + r * 2) % 8], x - .9 + k * .36, 1.55, -3.8); sh.rotation.y = .9 } });
    const mirror = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.4), new THREE.MeshStandardMaterial({ color: 0xcfe6f5, metalness: .25, roughness: .1, emissive: 0x5a6a78, emissiveIntensity: .3 })); mirror.position.set(-6.85, 1.3, 1.5); mirror.rotation.y = PI / 2; w.s.add(mirror); add(w.s, B(.08, 2.6, 1.6), 0x111111, -6.92, 1.3, 1.5);
    for (let i = 0; i < 3; i++) { const m = person({ kind: 'casual', tint: cols[i * 2 + 1], pantsTint: 0x3a5a8a, skin: SKIN[0], hair: HAIRC[0] }); m.position.set(3.2 + i * 1.1, 0, -1.6); m.rotation.y = .3; w.s.add(m) }
    o.clerk = person({ kind: 'woman', tint: 0x111111, skin: SKIN[2], hair: HAIRC[1] }); o.clerk.position.set(-3.5, 0, 0); o.clerk.rotation.y = .9; w.s.add(o.clerk);
  } else if (kind === 'sushi') {
    // conveyor-belt counter: plates glide past, tap to grab the one in front of you
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(5, 1), new THREE.MeshBasicMaterial({ map: ctex(512, 100, g => { g.fillStyle = '#b71c1c'; g.fillRect(0, 0, 512, 100); g.fillStyle = '#fff'; g.font = '900 60px Heebo,Arial'; g.textAlign = 'center'; g.fillText('SAKURA SUSHI 🍣', 256, 70) }) })); sg.position.set(0, 3.8, -4.88); w.s.add(sg);
    [-6.4, 6.4].forEach(x => { for (let i = 0; i < 3; i++) { const lan = add(w.s, Sp(.35, 12, 10), 0xff5a4a, x, 3.4, -3 + i * 2.6); lan.scale.y = 1.3; lan.material.emissive = new THREE.Color(0xc0301a); lan.material.emissiveIntensity = .5 } });
    add(w.s, B(9, 1, 1.6), 0x6b4a2f, 0, .5, -1.6); const belt = add(w.s, B(8.8, .06, .7), 0x333333, 0, 1.03, -1.6); add(w.s, B(9.2, .05, .7), 0x8a6440, 0, 1.0, -.5);
    o.chef = person({ kind: 'casual', tint: 0xffffff, pantsTint: 0x222222, skin: SKIN[3], hair: HAIRC[0], capHat: 0xffffff }); o.chef.position.set(0, 0, -3); o.chef.rotation.y = 0; w.s.add(o.chef); play(o.chef, 'phone');
    for (let i = -3; i <= 3; i++) { add(w.s, C(.22, .2, .05, 14), 0xb71c1c, i * 1.2, .72, .2); add(w.s, C(.05, .05, .72, 8), 0x222222, i * 1.2, .36, .2) }
    const PL = [['🍣', 'סלמון ניגירי', 18, 0xffffff], ['🍤', 'טמפורה שרימפס', 24, 0x1d3557], ['🍙', 'אוניגירי', 14, 0xd62828], ['🥢', 'רול אבוקדו', 16, 0x2a9d8f], ['🍱', 'מגש בנטו', 32, 0x111111], ['🍥', 'מאקי דג', 20, 0xf5c400]];
    o.plates = []; for (let i = 0; i < 10; i++) { const it = PL[i % PL.length]; const g = new THREE.Group(); add(g, C(.2, .16, .03, 18), it[3], 0, 0, 0); const sp = emojiSprite(it[0], .26); sp.position.y = .14; g.add(sp); g.position.set(-4.2 + i * .9, 1.08, -1.6); g.userData.it = it; w.s.add(g); o.plates.push(g) }
    o.beltX = 0;
  }
  w.u = (dt, t) => { if (o.plates) o.plates.forEach(p => { if (p.userData.taken) return; p.position.x += dt * .55; if (p.position.x > 4.3) p.position.x -= 9 }); if (o.boxes) o.boxes.forEach((b, i) => b.rotation.y = Math.sin(t * .8 + i) * .25); if (o.camF) return o.camF(dt, t); W.c.position.set(me.position.x * .5, 2.9, me.position.z + 4.6); W.c.lookAt(me.position.x * .5, 1.4, me.position.z - 2) };
  indoor(w, .3);
  return w;
}
/* ---------- TV commercial studio ---------- */
export function wStudio(lk) {
  const w = newWorld(0xeeeeee, 45);
  w.s.add(new THREE.HemisphereLight(0xffffff, 0x888888, .7));
  const key = new THREE.SpotLight(0xfff2dd, 1.6, 20, .6, .5); key.position.set(-3, 5, 4); key.castShadow = true; key.target.position.set(0, 1, 0); w.s.add(key); w.s.add(key.target);
  const fill = new THREE.PointLight(0xddeeff, .5, 12); fill.position.set(3, 3, 3); w.s.add(fill);
  // white cyclorama (curved backdrop)
  const wm = new THREE.MeshStandardMaterial({ color: 0xf6f6f6, roughness: 1 }); const bw = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), wm); bw.position.set(0, 4.5, -5); bw.receiveShadow = true; w.s.add(bw);[-1, 1].forEach(sd => { const sw = new THREE.Mesh(new THREE.PlaneGeometry(14, 9), wm); sw.position.set(sd * 6, 4.5, 1); sw.rotation.y = -sd * PI / 2; w.s.add(sw) });
  const fl = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .9 })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(2.4, .6), new THREE.MeshBasicMaterial({ map: ctex(512, 128, g => { g.fillStyle = '#d62828'; g.fillRect(0, 0, 512, 128); g.fillStyle = '#fff'; g.font = '900 64px Heebo,Arial'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('ספורט פלוס ⚡', 256, 86) }), transparent: true })); logo.position.set(-.3, 2.75, -4.9); w.s.add(logo);
  // softboxes + film camera on a tripod + crew
  [[-2.6, -1], [2.6, -1.2]].forEach(([x, z]) => { add(w.s, C(.03, .03, 2.2, 6), 0x222222, x, 1.1, z); const bx = add(w.s, B(.9, .9, .2), 0xffffff, x, 2.3, z); bx.material.emissive = new THREE.Color(0xffffff); bx.material.emissiveIntensity = .7; bx.lookAt(0, 1.2, 0) });
  const camG = new THREE.Group(); camG.position.set(.4, 0, 3.6); w.s.add(camG); [[-.25, .2], [.25, .2], [0, -.3]].forEach(([x, z]) => add(camG, C(.02, .02, 1.4, 6), 0x111111, x, .7, z)); add(camG, B(.35, .3, .6), 0x1a1a1a, 0, 1.45, 0); const lens = add(camG, C(.1, .12, .25, 16), 0x111111, 0, 1.45, -.4); lens.rotation.x = PI / 2; const recL = add(camG, Sp(.025, 8, 6), 0xff0000, .12, 1.62, -.25); recL.material.emissive = new THREE.Color(0xff0000);
  const dir = person({ kind: 'woman', tint: 0x222222, skin: SKIN[3], hair: HAIRC[4] }); dir.position.set(-1.6, 0, 3.2); dir.rotation.y = PI * .85; w.s.add(dir);
  const crew = casual(4); crew.position.set(1.4, 0, 3.4); crew.rotation.y = PI; w.s.add(crew); play(crew, 'phone');
  const clapB = new THREE.Group(); add(clapB, B(.3, .22, .02), 0x111111); const arm = add(clapB, B(.3, .05, .02), 0xffffff, 0, .14, 0); clapB.position.set(0, 1.4, 1.2); clapB.visible = false; w.s.add(clapB);
  // product: energy-drink can on a pedestal, ball and target box
  add(w.s, C(.25, .25, .9, 20), 0xdddddd, .85, .45, .2); const can = add(w.s, C(.045, .045, .14, 16), 0xd62828, .85, .97, .2); can.material.metalness = .7; can.material.roughness = .25;
  const me = person(lk); me.position.set(0, 0, 0); w.s.add(me);
  const bl = ball(w.s, .25, .11, .35); bl.visible = false;
  const box = new THREE.Group(); box.visible = false; w.s.add(box); const bm = new THREE.MeshStandardMaterial({ color: 0xffd400, emissive: 0xffaa00, emissiveIntensity: .6, transparent: true, opacity: .7 });[[0, 0, -.5, 1.2, 1, .05], [-.6, 0, 0, .05, 1, 1], [.6, 0, 0, .05, 1, 1], [0, -.5, 0, 1.2, .05, 1]].forEach(([x, y, z, a, b, c]) => add(box, B(a, b, c), bm, x, y, z));
  const arrow = add(w.s, new THREE.ConeGeometry(.12, .4, 12), 0x2fc56e, 0, .5, -1); arrow.rotation.x = -PI / 2; arrow.visible = false;
  let flashT = 0, shot = null, boxX = 0, held = false;
  w.o = { me, dir, can,
    clap() { clapB.visible = true; arm.rotation.z = .6; setTimeout(() => { arm.rotation.z = 0 }, 300); setTimeout(() => { clapB.visible = false }, 650) },
    flash() { flashT = .25 }, spot(ok) { key.color.set(ok ? 0xc8ffd0 : 0xfff2dd) },
    can(on) { held = on },
    target(on) { box.visible = on; bl.visible = on; arrow.visible = on; bl.position.set(.12, .11, -.45); arrow.position.z = -1.2; boxX = (Math.random() - .5) * 2.4; box.position.set(boxX * 1.4, .9, -4) },
    boxX: () => boxX, aim(x) { arrow.position.x = x * 1.4 * .3; arrow.rotation.z = -x * .35 },
    shoot(x, hit) { shot = { t: 0, from: bl.position.clone(), to: new THREE.Vector3(hit ? boxX * 1.4 : x * 1.4 + (x > boxX ? .9 : -.9), hit ? .9 : 1.6, -4.3) }; arrow.visible = false } };
  w.c.position.set(.4, 1.55, 3.4); w.c.lookAt(0, 1.15, 0);
  w.u = (dt, t) => {
    if (flashT > 0) { flashT -= dt; key.intensity = 1.6 + flashT * 14 } else key.intensity = 1.6;
    if (held) { const hp = me.userData.b.RightHand.getWorldPosition(new THREE.Vector3()); can.position.lerp(hp, Math.min(1, dt * 8)) }
    if (shot) { shot.t = Math.min(1, shot.t + dt * 2); bl.position.lerpVectors(shot.from, shot.to, shot.t); bl.position.y += Math.sin(shot.t * PI) * .6; bl.rotation.x -= dt * 12 }
    if (box.visible) { w.c.position.lerp(new THREE.Vector3(-.9, 2.1, 3.4), Math.min(1, dt * 2)); w.c.lookAt(0, .8, -2.4) }
    else { w.c.position.lerp(new THREE.Vector3(.7 + Math.sin(t * .2) * .2, 1.45, 3.0), Math.min(1, dt * 2)); w.c.lookAt(.3, 1.1, 0) }
    turnTo(me, box.visible ? PI : 0, dt, 6); turnTo(dir, Math.atan2(me.position.x - dir.position.x, me.position.z - dir.position.z), dt, 3);
  };
  indoor(w);
  return w;
}
/* ---------- driving the new car to training (chase cam, traffic, lane changes) ---------- */
export function convertible(col) {
  const c = new THREE.Group(); const m = mat(col, { roughness: .2, metalness: .65 });
  add(c, B(4.3, .5, 1.95), m, 0, .55, 0); add(c, B(1.2, .18, 1.95), m, 1.5, .86, 0); add(c, B(1, .22, 1.95), m, -1.65, .88, 0);
  [-.42, .42].forEach(z => { add(c, B(.55, .14, .6), 0x2b1a12, -.35, .78, z); add(c, B(.12, .4, .55), 0x2b1a12, -.7, .98, z) });
  const ws = add(c, B(.06, .45, 1.7), new THREE.MeshStandardMaterial({ color: 0x99bbdd, transparent: true, opacity: .35, roughness: .05 }), .55, 1.12, 0); ws.rotation.z = .5;
  const st = add(c, new THREE.TorusGeometry(.17, .03, 8, 20), 0x111111, .18, 1.02, -.42); st.rotation.y = PI / 2; st.rotation.z = .4;
  [[-1.35, .92], [-1.35, -.92], [1.4, .92], [1.4, -.92]].forEach(([x, z]) => { const wh = add(c, C(.37, .37, .3, 18), 0x111111, x, .37, z); wh.rotation.x = PI / 2; add(wh, C(.22, .22, .32, 12), 0xd0d0d0, 0, 0, 0, ); c.userData.wh = (c.userData.wh || []).concat(wh) });
  const hl = new THREE.MeshStandardMaterial({ color: 0xffffee, emissive: 0xffffcc }); add(c, B(.05, .12, .4), hl, 2.16, .65, .6); add(c, B(.05, .12, .4), hl, 2.16, .65, -.6);
  const tl = new THREE.MeshStandardMaterial({ color: 0xff2020, emissive: 0x880000 }); add(c, B(.05, .12, .45), tl, -2.16, .68, .6); add(c, B(.05, .12, .45), tl, -2.16, .68, -.6);
  return c;
}
export function wDrive(lk) {
  const w = wRunFP(lk); w.s.fog = new THREE.Fog(0x9fd9ff, 40, 150); if (w.o.armsG) { w.s.remove(w.o.armsG); W.chars = W.chars.filter(c => c !== w.o.fpBody); w.o.armsG = null; w.o.fpBody = null }
  w.s.traverse(q => { if (q.userData && q.userData.parked) q.visible = false });
  // lane markings
  for (let i = 0; i < 40; i++) { const d = add(w.s, B(.15, .02, 2), 0xffffff, 6, .05, -i * 6); d.castShadow = false; d.userData.dash = 1 }
  const dashes = []; w.s.traverse(q => q.userData.dash && dashes.push(q));
  const car = convertible(lk.carCol || 0xd62828); car.rotation.y = PI / 2; w.s.add(car);
  const me = person(lk); me.userData.sit = true; me.rotation.y = PI / 2; me.position.set(-.28, .32, -.42); car.add(me);
  const LANES = [4.55, 7.45]; const traffic = [];
  for (let i = 0; i < 5; i++) { const t = sportsCar([0x1565c0, 0xf5c400, 0xffffff, 0x2a9d4b, 0x444444][i]); t.rotation.y = PI / 2; t.userData.lane = i % 2; t.userData.v = 7 + Math.random() * 5; t.position.set(LANES[t.userData.lane], 0, -30 - i * 28); w.s.add(t); traffic.push(t) }
  Object.assign(w.o, { total: 360, lane: 1, x: LANES[1], car, me, traffic, LANES, gas: 0, crash: 0 });
  w.u = (dt, t) => {
    const o = w.o;
    if (o.crash > 0) { o.crash -= dt; o.speed *= Math.pow(.05, dt) }
    else o.speed += ((o.gas ? 26 : 9) - o.speed) * Math.min(1, dt * (o.gas ? .55 : .9));
    o.dist += o.speed * dt; const left = Math.max(0, o.total - o.dist);
    o.x += (LANES[o.lane] - o.x) * Math.min(1, dt * 5); car.position.x = o.x; car.rotation.y = PI / 2 + (LANES[o.lane] - o.x) * -.12;
    car.position.y = o.crash > 0 ? Math.abs(Math.sin(t * 40)) * .03 : 0;
    (car.userData.wh || []).forEach(wh => wh.rotation.y -= o.speed * dt / .37);
    w.s.children.forEach(() => { });
    dashes.forEach(d => { d.position.z += o.speed * dt; if (d.position.z > 10) d.position.z -= 240 });
    traffic.forEach(tc => { tc.position.z += (o.speed - tc.userData.v) * dt; if (tc.position.z > 14 || tc.position.z < -160) { tc.userData.lane = Math.random() < .5 ? 0 : 1; tc.userData.v = 6 + Math.random() * 6; tc.position.set(LANES[tc.userData.lane], 0, -110 - Math.random() * 40) }
      if (o.crash <= 0 && Math.abs(tc.position.x - o.x) < 1.6 && Math.abs(tc.position.z) < 4.3) { o.crash = 1.1; o.hits = (o.hits || 0) + 1; o.onHit && o.onHit(); tc.position.z -= 6 } });
    o.segs.forEach(s => { s.position.z += o.speed * dt; if (s.position.z > 12) s.position.z -= 26 * 8 });
    if (left < 80) { o.gate.visible = true; o.gate.position.z = -left } else o.gate.visible = false;
    const cx = o.x * .85 + 6 * .15; w.c.position.set(cx, 3.1, 5.6 + Math.min(2, o.speed / 14)); w.c.lookAt(o.x, .9, -9);
    me.userData.b.Head && look(me, (LANES[o.lane] - o.x) * -.3, 0);
  };
  return w;
}
/* ---------- training ground (free roam hub) ---------- */
export function wHub(lk, cfg) {
  const w = newWorld(0x87c6ff, 50); w.s.fog = new THREE.Fog(0x87c6ff, 45, 110);
  const sun = light(w.s, { range: 26, pos: [10, 18, 10] }); ground(w.s);
  // training pitch markings
  line(w.s, 28, .1, 0, -16); line(w.s, .1, 22, -14, -5); line(w.s, .1, 22, 14, -5); line(w.s, 28, .1, 0, 6);
  goal(w.s, -16, 5, 2);
  for (let i = 0; i < 8; i++)cone(w.s, -6 + i * 1.7, -10 + (i % 2) * 1.2, i % 2 ? 0xff7a00 : 0xffd400);
  for (let i = 0; i < 6; i++)ball(w.s, 3 + (i % 3) * .4, .11, -12 + (i / 3 | 0) * .4);
  // training pitch inside an empty red-seated bowl
  stand(w.s, { w: 46, z: -29, rows: 9, people: false, text: CFG.team, truss: true }); stand(w.s, { w: 44, x: -24, z: -5, rot: PI / 2, rows: 8, people: false }); stand(w.s, { w: 44, x: 24, z: -5, rot: -PI / 2, rows: 8, people: false, text: 'מרכז אימונים' });
  // fence + clubhouse
  for (let x = -20; x <= 20; x += 2.5) { add(w.s, C(.05, .05, 1.6, 6), 0x777777, x, .8, 13) }
  add(w.s, B(40, .05, .05), 0x777777, 0, 1.55, 13); add(w.s, B(40, .05, .05), 0x777777, 0, .8, 13);
  const club = add(w.s, B(10, 4, 5), 0xf1f1f1, -14, 2, -24); add(club, B(10.4, .4, 5.4), 0xd62828, 0, 2.1, 0);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1), new THREE.MeshBasicMaterial({ map: ctex(512, 86, g => { g.fillStyle = '#d62828'; g.fillRect(0, 0, 512, 86); g.fillStyle = '#fff'; g.font = 'bold 52px Heebo,Arial'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(CFG.team + ' – מרכז אימונים', 256, 60) }) })); sign.position.set(-14, 3.2, -21.45); w.s.add(sign);
  // stations
  const st = {};
  const ring = (id, x, z, txt, col = 0xffe000) => {
    const r = new THREE.Mesh(new THREE.RingGeometry(.9, 1.1, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .85, side: THREE.DoubleSide })); r.rotation.x = -PI / 2; r.position.set(x, .03, z); w.s.add(r);
    const lb = label(txt, { scale: 1.2 }); lb.position.set(x, 3.1, z); w.s.add(lb);
    st[id] = { x, z, r, lb, txt }; return st[id];
  };
  ring('drill', 0, -7, cfg.drillLabel || '⚽ תרגיל האימון', 0xffe000);
  const coach = coachP(); coach.position.set(-5, 0, -2); coach.rotation.y = .6; w.s.add(coach); ring('coach', -5, -.6, '🧑‍🏫 המאמן', 0x4fc3f7);
  // nutrition table
  const tbl = new THREE.Group(); tbl.position.set(8, 0, 2); w.s.add(tbl);
  add(tbl, B(2.4, .08, 1), 0xffffff, 0, .9, 0);[[-1.1, -.4], [1.1, -.4], [-1.1, .4], [1.1, .4]].forEach(([x, z]) => add(tbl, C(.04, .04, .9, 6), 0x888888, x, .45, z));
  ['🥗', '🍌', '🥤', '🍎', '🍩'].forEach((e, i) => { const s = emojiSprite(e, .4); s.position.set(-.9 + i * .45, 1.15, 0); tbl.add(s) });
  add(tbl, B(2.6, .05, 1.3), 0xd62828, 0, 2.3, 0); [-1.2, 1.2].forEach(x => add(tbl, C(.03, .03, 2.3, 6), 0xdddddd, x, 1.15, .6));
  const chef = person({ kind: 'woman', tint: 0xffffff, skin: SKIN[2] }); chef.position.set(8, 0, .9); w.s.add(chef);
  ring('food', 8, 3.3, '🥗 פינת תזונה', 0x7cff7c);
  // gym / physio tent
  const tent = new THREE.Group(); tent.position.set(9, 0, -9); w.s.add(tent);
  add(tent, new THREE.ConeGeometry(3, 2, 4), 0xffffff, 0, 3.2, 0).rotation.y = PI / 4;[[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(([x, z]) => add(tent, C(.05, .05, 2.2, 6), 0xaaaaaa, x, 1.1, z));
  add(tent, B(1.8, .5, .7), 0x1d3557, 0, .25, 0); add(tent, C(.03, .03, 1.6, 8), 0x888888, -1, 1, -.8).rotation.z = PI / 2; add(tent, C(.12, .12, .1, 12), 0x222222, -1.8, 1, -.8).rotation.z = PI / 2; add(tent, C(.12, .12, .1, 12), 0x222222, -.2, 1, -.8).rotation.z = PI / 2;
  add(tent, C(.45, .45, .6, 20, true), 0x6fc3ff, 1.2, .3, 1).material.side = THREE.DoubleSide;
  ring('gym', 9, -5.6, '💪 חדר כושר / טיפולים', 0xff9de0);
  // fans behind fence
  const fans = []; for (let i = 0; i < 5; i++) { const f = casual(i); f.position.set(-12 + i * 1.3, 0, 14.2); f.rotation.y = PI; w.s.add(f); fans.push(f) }
  ring('fans', -9.5, 11.5, '✍️ אוהדים', 0xffb347);
  // teammates
  const mates = [];
  (cfg.mates || []).forEach((id, i) => { const m = teammate(id); const p = [[3.5, 2.5], [-2, -12]][i]; m.position.set(p[0], 0, p[1]); m.rotation.y = i ? .4 : -.8; w.s.add(m); mates.push(m); ring('mate' + i, p[0], p[1] + 1.4, '💬 ' + m.userData.o.name, 0xffffff) });
  // exit
  ring('exit', 0, 11, '🚪 לסיים את היום', 0xff6b6b);
  const me = person(lk); me.position.set(0, 0, 9); me.rotation.y = PI; w.s.add(me);
  w.o = { st, me, coach, mates, fans, chef, sun };
  let camP = new THREE.Vector3(0, 8, 18);
  w.u = (dt, t) => {
    for (const k in st) { const s = st[k]; s.r.material.opacity = (s.done ? .25 : .6) + Math.sin(t * 4) * .2; s.lb.position.y = 3.1 + Math.sin(t * 2 + s.x) * .08 }
    const tgt = new THREE.Vector3(me.position.x, 7.5, me.position.z + 9.5); camP.lerp(tgt, Math.min(1, dt * 4)); w.c.position.copy(camP); w.c.lookAt(me.position.x, 1, me.position.z - 1);
    sun.position.set(me.position.x + 10, 18, me.position.z + 10); sun.target.position.set(me.position.x, 0, me.position.z);
    fans.forEach((f, i) => { const u = f.userData; u.nx = u.nx ?? (2 + i * 1.3); u.nx -= dt; if (u.nx <= 0) { u.nx = 4 + Math.random() * 5; if (u.name === 'idle') onceAt(f, ['happyG', 'ack', 'nod', 'jump'][Math.random() * 4 | 0], 0, 'idle') } }); // real gesture clips, no hand-made arm waving
    mates.concat([coach]).forEach(n => { const dx = me.position.x - n.position.x, dz = me.position.z - n.position.z; if (dx * dx + dz * dz < 25 && !w.o.busyTalk) turnTo(n, Math.atan2(dx, dz), dt, 2.5) });
  };
  return w;
}

/* ---------- drills ---------- */
export function wSprint(lk, rivalId = 'jimmy') {
  const w = newWorld(0x87c6ff, 52); w.s.fog = new THREE.Fog(0x87c6ff, 30, 90); light(w.s, { range: 20 }); ground(w.s);
  [-0.8, .8, 2.4].forEach(z => line(w.s, 30, .08, 0, z)); line(w.s, .1, 3.2, 12.5, .8);
  const fin = new THREE.Mesh(new THREE.PlaneGeometry(.8, 3.2), new THREE.MeshStandardMaterial({ map: ctex(32, 128, c => { for (let y = 0; y < 16; y++)for (let x = 0; x < 4; x++) { c.fillStyle = (x + y) % 2 ? '#111' : '#fff'; c.fillRect(x * 8, y * 8, 8, 8) } }) })); fin.rotation.x = -PI / 2; fin.position.set(-12, .012, .8); w.s.add(fin);
  const tape = add(w.s, B(.03, .05, 3.6), 0xd62828, -12, 1.3, .8);
  const me = person(lk); me.rotation.y = -PI / 2; me.position.set(12, 0, 0); w.s.add(me);
  const riv = teammate(rivalId); riv.rotation.y = -PI / 2; riv.position.set(12, 0, 1.6); w.s.add(riv);
  const coach = coachP(); coach.position.set(-13.5, 0, -1.6); coach.rotation.y = .8; w.s.add(coach);
  w.o = { p1: 0, p2: 0, go: false, me, riv, coach };
  let l1 = 12, l2 = 12, cx = 12;
  w.u = (dt, t) => {
    // smooth: taps build speed that fades; running animation keyed to real speed (no start/stop flicker)
    w.o.spd = (w.o.spd || 0) * Math.pow(.6, dt); const x1 = Math.max(-12.5, l1 - w.o.spd * dt); w.o.p1 = Math.min(100, (12 - x1) / .24);
    const x2t = 12 - w.o.p2 * .24; const x2 = l2 + (x2t - l2) * Math.min(1, dt * 8); const v2 = (l2 - x2) / Math.max(dt, 1e-3); l1 = x1; l2 = x2;
    me.position.x = x1; riv.position.x = x2;
    if (w.o.spd > .7) runA(me, .6 + w.o.spd / 9); else if (w.o.spd < .35) idle(me);
    if (v2 > .5) runA(riv, .6 + v2 / 9); else if (v2 < .2) idle(riv);
    cx += (Math.min(x1, x2) + 1.5 - cx) * Math.min(1, dt * 3); w.c.position.set(cx - 1, 2.3, 8.5); w.c.lookAt(cx - 2, 1, .8);
    tape.visible = Math.min(x1, x2) > -12;
  };
  return w;
}
export function wPen(lk, opts = {}) {
  const w = newWorld(opts.night ? 0x0c1630 : 0x87c6ff, 36); w.s.fog = new THREE.Fog(opts.night ? 0x0c1630 : 0x87c6ff, 40, 110);
  let crs = null; if (opts.stadium) { const sg = new THREE.Group(); w.s.add(sg); crs = stadiumBase(sg, opts.night, true).crs; sg.position.z = 41.5 } else { light(w.s, { pos: [5, 14, 8], range: 16, target: [0, 0, -6] }); ground(w.s); }
  const gz = -11; goal(w.s, gz); line(w.s, 40, .08, 0, gz); line(w.s, .08, 5.5, -9, gz + 2.75); line(w.s, .08, 5.5, 9, gz + 2.75); line(w.s, 18, .08, 0, gz + 5.5);
  const kp = person({ name: '', num: 1, shirt: opts.gkShirt || 0x2a9d4b, socks: opts.gkShirt || 0x2a9d4b, shorts: 0x111111, gloves: 0xff7a00, skin: SKIN[opts.gkSkin ?? 3], hair: HAIRC[4], anim: 'gk' }); kp.position.set(0, 0, gz + .3); w.s.add(kp);
  const me = person(lk); w.s.add(me); placeKicker(me, 0, 0, PI + .3); play(me, 'idle', 0);
  const bl = ball(w.s, 0, .11, 0);
  const tg = new THREE.Group(); w.s.add(tg); const tm = new THREE.MeshBasicMaterial({ color: 0xffe000 });
  tg.add(new THREE.Mesh(new THREE.TorusGeometry(.26, .035, 8, 32), tm)); tg.add(new THREE.Mesh(new THREE.CircleGeometry(.06, 16), tm)); tg.position.set(0, 1.25, gz + .4); tg.scale.setScalar(1.4);
  w.o = { tx: 0, kx: 50, kick: null, me, kp, ball: bl, tg, crs, celebrate: 0 };
  w.c.position.set(.35, 1.9, 4.2); w.c.lookAt(0, 1.0, gz);
  const X = p => (p - 50) / 100 * 8;
  w.u = (dt, t) => {
    const o = w.o; tg.position.x = X(o.tx); tg.position.y = o.ty ?? 1.25; tg.rotation.z += dt * 2;
    if (!o.kick) { kp.position.x = X(o.kx); kp.scale.x = 1; play(kp, 'gk'); if (!o.placed) { o.placed = 1; placeKicker(me, 0, 0, PI + .3); bl.position.set(0, .11, 0) } if (!o.celebrating && me.userData.name !== 'pen') play(me, 'idle') }
    else {
      const k = o.kick; if (!k.st) { k.st = 1; onceAt(me, 'pen', .45, 'idle') } k.t += dt;
      const ty = o.ty ?? 1.25, gx = X(k.x);
      if (k.t > .28) {
        const bs = Math.min(1, (k.t - .28) / .42);
        if (bs < 1) bl.position.set(gx * bs * (k.res === 'miss' ? 1.25 : 1), .11 + (ty - .11) * bs + Math.sin(bs * PI) * .5 + (k.res === 'over' ? bs * 2 : 0), gz * bs);
        else if (k.res === 'goal' || k.res === 'post-in') { const e = Math.min(1, (k.t - .7) / .3); bl.position.set(gx, Math.max(.11, ty - e * 1.3), gz - e * 1.4) }
        else if (k.res === 'save') { const e = Math.min(1, (k.t - .7) / .5); bl.position.set(gx + e * 1.5, .11 + Math.max(0, Math.sin(e * PI)) * 1.2, gz + .4 + e * 5) }
        else { const e = Math.min(1, (k.t - .7) / .4); bl.position.set(gx * 1.25 * (1 + e * .3), ty + .5 + e * (k.res === 'over' ? 3 : .4), gz - e * 4) }
        bl.rotation.x -= dt * 14;
      }
      const dive = Math.min(1, Math.max(0, (k.t - .31) / .4)); const k0 = X(k.kx), dx = k.res === 'save' ? gx : k0 + (gx - k0) * (Math.abs(gx - k0) < 1.2 ? .35 : .62); // always dives toward the ball – reaches it only on a save
      if (k.t > .31 && !k.dv) { k.dv = 1; kp.scale.x = dx >= X(k.kx) ? 1 : -1; onceAt(kp, 'dive', .94, 'gk') }
      kp.position.x = k0 + (dx - k0) * dive * (k.res === 'save' ? .8 : .55); expr(kp, k.res === 'save' ? 'happy' : 'shock');
    }
    if (o.crs && o.celebrate > 0) { o.celebrate -= dt; o.crs.forEach(c => c.jump(t, .35)) }
  };
  return w;
}
export function wSlalom(lk) {
  const w = newWorld(0x87c6ff, 50); w.s.fog = new THREE.Fog(0x87c6ff, 30, 90); const sun = light(w.s, { range: 16, pos: [8, 16, 8] }); ground(w.s);
  const gates = []; for (let i = 0; i < 7; i++) { const x = (i % 2 ? 1 : -1) * (1.2 + Math.random() * 1.2), z = -4 - i * 5; cone(w.s, x - 1, z); cone(w.s, x + 1, z); const r = add(w.s, B(2, .02, .3), 0xffe000, x, .02, z); r.castShadow = false; gates.push({ x, z, r, ok: false }) }
  goal(w.s, -42, 5, 2);
  const me = person(lk); me.position.set(0, 0, 2); me.rotation.y = PI; w.s.add(me);
  const bl = ball(w.s, 0, .11, 1.4);
  w.o = { me, ball: bl, gates, sun };
  w.u = (dt, t) => { w.c.position.set(me.position.x * .5, 6.5, me.position.z + 8); w.c.lookAt(me.position.x * .7, 0, me.position.z - 4); sun.position.set(me.position.x + 8, 16, me.position.z + 8); sun.target.position.copy(me.position) };
  return w;
}

/* ---------- stadium (match) ---------- */
/* red-seated stand like a modern bowl: lower tier, white concourse band, optional upper tier, cantilever roof, team name in white seats */
export function stand(s, { w = 80, x = 0, z = -60, rot = 0, rows = 10, people = true, colors, text, upper = false, truss = false, night = false } = {}) {
  const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = rot; s.add(G); const crs = [];
  crs.push(crowd(G, { w, z: 0, rows, people, colors }));
  const a = Math.atan(.5), L = rows * 1.2 * Math.sqrt(1.25);
  const letters = (y0, z0, len, txt) => { const tx = ctex(1024, 256, g => { g.clearRect(0, 0, 1024, 256); g.fillStyle = '#ffffff'; g.font = '900 170px Heebo,Arial'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(txt, 512, 200, 980) }); tx.anisotropy = 8; const pl = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w * .7, 70), len * .82), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: .8, depthWrite: false })); pl.rotation.x = -(PI / 2 - a); pl.position.set(0, y0, z0); G.add(pl) };
  if (text) letters(.62 + rows * .3, -rows * .6 + .62, L, text);
  let top = rows * .6 + .6, back = -rows * 1.2;
  if (upper) {
    add(G, B(w, 1.6, .4), 0xf4f4f4, 0, top + .9, back - .2); const stp = add(G, B(w, .12, .42), 0xd62828, 0, top + .2, back - .2); stp.material.emissive = new THREE.Color(night ? 0x801010 : 0);
    const gl = add(G, B(w, .5, .1), 0x2a3440, 0, top + 1.2, back - .45); gl.material.metalness = .6;
    const ur = 9; crs.push(crowd(G, { w, z: back - 1.4, y: top + 1.7, rows: ur, people, colors }));
    if (text) letters(top + 1.7 + .62 + ur * .3, back - 1.4 - ur * .6 + .62, ur * 1.2 * Math.sqrt(1.25), text);
    top = top + 1.7 + ur * .6 + .6; back = back - 1.4 - ur * 1.2;
  }
  // back wall + cantilever roof (white underside, grey top), light strip on its edge
  add(G, B(w, top + 2.6, .4), 0xdedede, 0, (top + 2.6) / 2, back - .4);
  const depth = -back + 4; const roof = add(G, B(w + 2, .35, depth), 0xf2f2f2, 0, top + 2.8, back + depth / 2 - 1.2); roof.castShadow = false;
  const rt = add(G, B(w + 2, .15, depth), 0x9aa4ae, 0, top + 3.05, back + depth / 2 - 1.2); rt.castShadow = false;
  const edge = add(G, B(w + 2, .25, .3), night ? 0xffffff : 0xdfe6ee, 0, top + 2.6, 2.6); edge.material.emissive = new THREE.Color(night ? 0xfff6d8 : 0x000000); edge.material.emissiveIntensity = night ? 1.2 : 0;
  for (let i = 0; i < 6; i++) { const can = add(G, B(.5, .35, .35), 0x666f78, -w / 2 + w * (i + .5) / 6, top + 2.35, 2.2); can.castShadow = false }
  if (truss) { const tm = mat(0xc8ced4, { metalness: .7, roughness: .35 }); const ty = top + 5.2; [ty, ty + 2].forEach(yy => add(G, B(w * .7, .22, .22), tm, 0, yy, back + 2)); for (let i = 0; i <= 18; i++) { const xx = -w * .35 + i * w * .7 / 18; const v = add(G, B(.15, 2, .15), tm, xx, ty + 1, back + 2); const d = add(G, B(.12, 2.6, .12), tm, xx + w * .7 / 36, ty + 1, back + 2); d.rotation.z = i % 2 ? .75 : -.75 } [-1, 1].forEach(sd => { const sup = add(G, B(.4, ty - top, .4), tm, sd * w * .35, (ty + top) / 2 + 1.4, back + 2) }) }
  return crs;
}
export function stadiumBase(s, night, small) {
  s.add(new THREE.HemisphereLight(night ? 0x9fb8ff : 0xcfe8ff, 0x2a4a2a, night ? .55 : .75));
  const sun = new THREE.DirectionalLight(night ? 0xfff6e8 : 0xfff4e0, night ? .9 : 1.1); sun.position.set(12, 30, 14); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const k = sun.shadow.camera; k.left = k.bottom = -22; k.right = k.top = 22; k.far = 100; s.add(sun); s.add(sun.target);
  const pitchT = ctex(512, 512, (g, w, h) => { for (let i = 0; i < 8; i++) { const gr = g.createLinearGradient(0, i * 64, 0, i * 64 + 64); const a = i % 2 ? ['#2f8a33', '#348f37'] : ['#3fa043', '#46a849']; gr.addColorStop(0, a[0]); gr.addColorStop(1, a[1]); g.fillStyle = gr; g.fillRect(0, i * 64, w, 64) } for (let i = 0; i < 40; i++) { const x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 50; const cg = g.createRadialGradient(x, y, 0, x, y, r); cg.addColorStop(0, Math.random() < .5 ? 'rgba(10,60,10,.12)' : 'rgba(160,210,100,.08)'); cg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = cg; g.fillRect(x - r, y - r, r * 2, r * 2) } for (let i = 0; i < 9000; i++) { g.strokeStyle = `rgba(${20 + Math.random() * 40 | 0},${90 + Math.random() * 80 | 0},${20 + Math.random() * 25 | 0},.4)`; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - .5) * 2, y - 2 - Math.random() * 3); g.stroke() } }, 4, 6);
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(76, 112), new THREE.MeshStandardMaterial({ map: pitchT, roughness: 1 })); pitch.rotation.x = -PI / 2; pitch.receiveShadow = true; s.add(pitch);
  const out = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), mat(0x2f6b30)); out.rotation.x = -PI / 2; out.position.y = -.02; s.add(out);
  // lines (68 x 105)
  line(s, .1, 105, -34, 0); line(s, .1, 105, 34, 0); line(s, 68, .1, 0, -52.5); line(s, 68, .1, 0, 52.5); line(s, 68, .1, 0, 0);
  const cc = new THREE.Mesh(new THREE.RingGeometry(9.1, 9.2, 64), new THREE.MeshBasicMaterial({ color: 0xffffff })); cc.rotation.x = -PI / 2; cc.position.y = .01; s.add(cc);
  [-1, 1].forEach(sd => { const z0 = sd * 52.5; line(s, 40.3, .1, 0, z0 - sd * 16.5); line(s, .1, 16.5, -20.15, z0 - sd * 8.25); line(s, .1, 16.5, 20.15, z0 - sd * 8.25); line(s, 18.3, .1, 0, z0 - sd * 5.5); line(s, .1, 5.5, -9.15, z0 - sd * 2.75); line(s, .1, 5.5, 9.15, z0 - sd * 2.75); const ps = new THREE.Mesh(new THREE.CircleGeometry(.15, 12), new THREE.MeshBasicMaterial({ color: 0xffffff })); ps.rotation.x = -PI / 2; ps.position.set(0, .012, z0 - sd * 11); s.add(ps) });
  // boards
  const adT = ctex(1024, 64, g => { const ads = [['גול TV', '#1565c0'], ['ספורט פלוס', '#d62828'], ['קפה בוקר ☕', '#5a3311'], [CFG.team, '#d62828'], ['נעלי כוכב', '#111'], ['ליגת העל', '#2a9d4b']]; ads.forEach(([t, c], i) => { g.fillStyle = c; g.fillRect(i * 171, 0, 171, 64); g.fillStyle = '#fff'; g.font = 'bold 30px Heebo,Arial'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(t, i * 171 + 85, 43) }) }, 3, 1);
  const adM = new THREE.MeshStandardMaterial({ map: adT, emissive: 0xffffff, emissiveMap: adT, emissiveIntensity: .35 });
  [[0, -56, 0], [0, 56, PI], [-37, 0, PI / 2], [37, 0, -PI / 2]].forEach(([x, z, r]) => { const b = new THREE.Mesh(B(r ? 112 : 76, .9, .2), adM); b.position.set(x, .45, z); b.rotation.y = r; s.add(b) });
  const crs = [];
  const fc = [0xd62828, 0xd62828, 0xffffff, 0xf5c400, 0x1d3557, 0xd62828];
  const nm = CFG.team;
  crs.push(...stand(s, { w: 80, z: -60, rows: small ? 8 : 12, colors: fc, text: nm, upper: !small, truss: !small, night }));
  if (!small) { crs.push(...stand(s, { w: 80, z: 60, rot: PI, rows: 12, colors: fc, text: '⚽ ' + nm, night })); crs.push(...stand(s, { w: 112, x: -41, z: 0, rot: PI / 2, rows: 12, colors: fc, upper: true, night })); crs.push(...stand(s, { w: 112, x: 41, z: 0, rot: -PI / 2, rows: 12, colors: fc, upper: true, night }));
    // distant city rooftops between the corners
    for (let i = 0; i < 26; i++) { const an = i / 26 * PI * 2, r = 120 + Math.random() * 20; const h2 = 6 + Math.random() * 14; add(s, B(8 + Math.random() * 8, h2, 8), [0xb7a99a, 0x9c8e80, 0xc9bfb3][i % 3], Math.cos(an) * r, h2 / 2, Math.sin(an) * r).castShadow = false } }
  if (night) [[-40, -58], [40, -58], [-40, 58], [40, 58]].forEach(([x, z]) => { const l = new THREE.PointLight(0xfff6e8, .6, 120); l.position.set(x * .8, 22, z * .8); s.add(l) });
  return { sun, crs };
}
export function wStadium(lk, opp, night) {
  const w = newWorld(night ? 0x0c1630 : 0x87c6ff, 50); w.s.fog = new THREE.Fog(night ? 0x0c1630 : 0x87c6ff, 130, 280);
  const base = stadiumBase(w.s, night);
  goal(w.s, -52.5); goal(w.s, 52.5, 7.32, 2.44, -1);
  w.o = { base, sun: base.sun, crs: base.crs, celebrate: 0 };
  w.u = (dt, t) => { if (w.o.celebrate > 0) { w.o.celebrate -= dt; base.crs.forEach(c => c.jump(t, .35)) } if (w.o.tick) w.o.tick(dt, t) };
  return w;
}

/* ---------- locker / office / press / fans ---------- */
export function wLocker(lk, mates) {
  const w = newWorld(0x2c3b4d, 50);
  w.s.add(new THREE.HemisphereLight(0xffffff, 0x445566, .8));
  [-2, 2].forEach(x => { const l = new THREE.PointLight(0xfff6e0, .8, 12); l.position.set(x, 3, 1); l.castShadow = true; l.shadow.mapSize.set(512, 512); w.s.add(l) });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ map: tileT('#9aa7b3', '#8a96a3', 10) })); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  add(w.s, B(14, 3.6, .1), 0x41566f, 0, 1.8, -2.2);
  for (let i = 0; i < 11; i++) { const x = -5 + i; const lk2 = add(w.s, B(.92, 2.1, .5), i % 2 ? 0xd62828 : 0xf2f2f2, x, 1.05, -1.9); for (let v = 0; v < 3; v++)add(lk2, B(.5, .03, .02), 0x333333, 0, .75 - v * .08, .26); if (i % 3 === 1) { const sh = add(w.s, B(.5, .6, .04), 0xd62828, x, 1.6, -1.63) } }
  add(w.s, B(8, .08, .5), 0x8a5a33, 0, .45, -.9);
  const board = add(w.s, B(1.8, 1.2, .06), 0x1e6b34, 3.8, 1.6, -1.6); const bt = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.1), new THREE.MeshBasicMaterial({ map: ctex(256, 168, g => { g.fillStyle = '#1e6b34'; g.fillRect(0, 0, 256, 168); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(8, 8, 240, 152); g.beginPath(); g.moveTo(128, 8); g.lineTo(128, 160); g.stroke(); g.font = 'bold 22px Arial'; g.fillStyle = '#fff';[[40, 40], [40, 128], [80, 84], [170, 50], [190, 120]].forEach(([x, y]) => g.fillText('X', x, y)); g.fillStyle = '#ffd400';[[100, 40], [100, 128], [150, 84]].forEach(([x, y]) => g.fillText('O', x, y)); g.strokeStyle = '#ffd400'; g.beginPath(); g.moveTo(100, 84); g.quadraticCurveTo(160, 30, 220, 84); g.stroke() }) })); bt.position.set(3.8, 1.6, -1.56); w.s.add(bt);
  const ppl = {};
  (mates || ['alon', 'jimmy', 'dani']).forEach((id, i) => { const m = teammate(id); m.position.set(-2.4 + i * 1.6, sitY(.49), -.95); m.userData.sit = true; w.s.add(m); ppl[id] = m });
  const coach = coachP(); coach.position.set(2.6, 0, .2); coach.rotation.y = -.6; w.s.add(coach); ppl.coach = coach;
  w.o = { ppl, focus: null, dance: false };
  let fx = 0;
  w.u = (dt, t) => {
    const o = w.o;
    if (o.dance && ppl.jimmy) { const p = ppl.jimmy; if (p.userData.sit) { p.userData.sit = false; p.position.set(p.position.x, 0, -.2); play(p, 'dance') } }
    const f = o.focus && ppl[o.focus]; const tx = f ? f.position.x : 0; fx += (tx - fx) * Math.min(1, dt * 3);
    w.c.position.set(fx * .8, 1.6, f ? 2.6 : 4.4); w.c.lookAt(fx, f === coach ? 1.4 : .95, -.6);
  };
  indoor(w);
  return w;
}
export function wOffice(lk) {
  const w = newWorld(0x3a4a5a, 45);
  light(w.s, { hemi: [0xfff3e0, 0x334455, .8], sun: [0xffffff, .8], pos: [-3, 6, 4], range: 6 });
  room(w.s, { floor: 0x6b5a4a, wall: 0xdfe6ee, w: 10, d: 10 });
  add(w.s, B(2.4, .08, 1.1), 0x5a3b22, 0, .78, -.9); add(w.s, B(2.3, .7, .1), 0x4a2f1b, 0, .4, -1.35);
  add(w.s, B(.5, .35, .03), 0x222222, -.6, 1.0, -1.1); const lap = add(w.s, B(.46, .3, .01), 0x3388ff, -.6, 1.0, -1.08); lap.material.emissive = new THREE.Color(0x224488);
  const tro = new THREE.Group(); tro.position.set(.8, .82, -1.2); w.s.add(tro); add(tro, C(.1, .06, .2, 16), 0xf5c400, 0, .2, 0); add(tro, C(.04, .04, .1, 8), 0xf5c400, 0, .05, 0); add(tro, B(.15, .05, .15), 0x333333, 0, 0, 0);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.2), new THREE.MeshBasicMaterial({ map: ctex(256, 154, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 154); g.strokeStyle = '#1e6b34'; g.lineWidth = 3; g.strokeRect(6, 6, 244, 142); g.font = 'bold 20px Arial'; g.fillStyle = '#d62828';[[60, 40], [60, 110], [120, 75], [190, 40], [190, 110]].forEach(([x, y]) => g.fillText('●', x, y)) }) })); board.position.set(0, 2.1, -3.0); w.s.add(board);
  add(w.s, B(.6, .5, .6), 0x222222, 0, .25, -1.9);
  const coach = coachP(); coach.position.set(0, sitY(.5), -1.75); coach.userData.sit = true; w.s.add(coach);
  add(w.s, B(.6, .08, .6), 0x333333, 0, .46, .4); add(w.s, B(.6, .6, .08), 0x333333, 0, .75, .7);
  const me = person(lk); me.position.set(0, sitY(.5), .35); me.rotation.y = PI; me.userData.sit = true; w.s.add(me);
  w.o = { coach, me };
  w.u = (dt, t) => { w.c.position.set(1.6, 1.6, 1.9); w.c.lookAt(-.2, 1.0, -1.2) };
  indoor(w);
  return w;
}
export function wPress(lk) {
  const w = newWorld(0x1a1f2e, 45);
  w.s.add(new THREE.HemisphereLight(0xffffff, 0x222233, .7));
  const key = new THREE.SpotLight(0xffffff, 1.3, 20, .6, .5); key.position.set(0, 5, 4); key.target.position.set(0, 1, -1); w.s.add(key); w.s.add(key.target);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), mat(0x2b2f3a)); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  const bdT = ctex(512, 256, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 256); for (let y = 0; y < 4; y++)for (let x = 0; x < 4; x++) { const c = (x + y) % 2; g.fillStyle = c ? '#d62828' : '#1565c0'; g.font = 'bold 19px Heebo,Arial'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(c ? CFG.team : 'ליגת העל', 64 + x * 128, 40 + y * 64) } }, 2, 1);
  const bd = new THREE.Mesh(new THREE.PlaneGeometry(8, 3.2), new THREE.MeshStandardMaterial({ map: bdT })); bd.position.set(0, 1.6, -2.2); w.s.add(bd);
  add(w.s, B(3, .08, .8), 0xd62828, 0, .8, -1.2); add(w.s, B(3, .75, .05), 0xb71c1c, 0, .4, -.82);
  const mics = [];[-.5, -.2, .1, .4].forEach((x, i) => { const m = add(w.s, C(.012, .012, .35, 6), 0x222222, x * .6, 1.0, -.95); add(m, Sp(.035, 8, 6), [0xd62828, 0x1565c0, 0xf5c400, 0x2a9d4b][i], 0, .19, 0); m.rotation.x = .4; mics.push(m) });
  const me = person(lk); me.position.set(0, sitY(.5), -1.6); me.userData.sit = true; w.s.add(me);
  const press = []; for (let i = 0; i < 6; i++) { const j = casual(i + 2); j.position.set(-2.5 + (i % 3) * 2.5, sitY(.45), 2 + (i / 3 | 0) * 1.6); j.rotation.y = PI; j.userData.sit = true; w.s.add(j); add(w.s, B(.5, .08, .5), 0x444444, j.position.x, .42, j.position.z + .05); press.push(j) }
  const flash = new THREE.PointLight(0xffffff, 0, 12); flash.position.set(0, 2, 2); w.s.add(flash);
  const cam = add(w.s, B(.3, .25, .4), 0x111111, 2.2, 1.5, 3); add(w.s, C(.03, .03, 1.4, 6), 0x333333, 2.2, .7, 3);
  w.o = { me, press, flash, asker: null };
  w.u = (dt, t) => {
    w.c.position.set(Math.sin(t * .2) * .3, 1.45, 1.1); w.c.lookAt(0, 1.15, -1.6);
    flash.intensity = Math.random() < .03 ? 3 : flash.intensity * .8;
    press.forEach((p, i) => { const a = ease(p, 'hand', p === w.o.asker ? 1 : 0, dt, 3); if (a > .01) bend(p, { RightArm: [2.6 * a, 0, 0] }) });
  };
  indoor(w);
  return w;
}
export function wFans(lk) {
  const w = newWorld(0x0c1630, 48); w.s.fog = new THREE.Fog(0x0c1630, 15, 60);
  w.s.add(new THREE.HemisphereLight(0xaabbff, 0x223322, .6));
  const lamp = new THREE.SpotLight(0xfff0d0, 1.6, 25, .8, .5); lamp.position.set(0, 7, 2); lamp.castShadow = true; lamp.target.position.set(0, 0, 0); w.s.add(lamp); w.s.add(lamp.target);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), mat(0x555a60)); fl.rotation.x = -PI / 2; fl.receiveShadow = true; w.s.add(fl);
  const wall = add(w.s, B(30, 8, 1), 0x9aa5b1, 0, 4, -4); add(w.s, B(4, 3, .2), 0x222222, 0, 1.5, -3.45);
  const sgn = new THREE.Mesh(new THREE.PlaneGeometry(5, .8), new THREE.MeshBasicMaterial({ map: ctex(512, 80, g => { g.fillStyle = '#d62828'; g.fillRect(0, 0, 512, 80); g.fillStyle = '#fff'; g.font = 'bold 46px Heebo,Arial'; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText('אצטדיון ' + CFG.team, 256, 56) }) })); sgn.position.set(0, 3.6, -3.45); w.s.add(sgn);
  for (let x = -8; x <= 8; x += 1.2) { add(w.s, B(.05, 1.1, .05), 0xdddddd, x, .55, 1.4) } add(w.s, B(16, .06, .06), 0xdddddd, 0, 1.08, 1.4);
  const fans = []; for (let i = 0; i < 7; i++) { const f = casual(i + 1); f.position.set(-3.6 + i * 1.2, 0, 2.2 + (i % 2) * .5); f.rotation.y = PI; w.s.add(f); fans.push(f); expr(f, 'happy') }
  const me = person(lk); me.position.set(0, 0, .3); w.s.add(me); expr(me, 'happy');
  // the thing the fan hands over to sign (shirt / ball / poster), held over the fence
  const held = new THREE.Group(); held.visible = false; w.s.add(held);
  const shirtT = ctex(128, 128, g => { g.fillStyle = '#d62828'; g.beginPath(); g.moveTo(40, 10); g.lineTo(8, 30); g.lineTo(18, 52); g.lineTo(30, 46); g.lineTo(30, 122); g.lineTo(98, 122); g.lineTo(98, 46); g.lineTo(110, 52); g.lineTo(120, 30); g.lineTo(88, 10); g.quadraticCurveTo(64, 26, 40, 10); g.fill(); g.fillStyle = '#fff'; g.font = '900 46px Heebo,Arial'; g.textAlign = 'center'; g.fillText(lk.num || 10, 64, 96) });
  const shirtM = new THREE.Mesh(new THREE.PlaneGeometry(.55, .55), new THREE.MeshStandardMaterial({ map: shirtT, transparent: true, side: THREE.DoubleSide })); held.add(shirtM);
  const ballM = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 14), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5 })); held.add(ballM);
  const posterM = new THREE.Mesh(new THREE.PlaneGeometry(.4, .55), new THREE.MeshStandardMaterial({ color: 0x1d3557, side: THREE.DoubleSide })); held.add(posterM);
  w.o = { me, fans, cur: 0, sign: 0 };
  w.o.setSign = (on, item, ok) => { w.o.sign = on ? 1 : 0; if (on) { held.visible = true; shirtM.visible = item === 'shirt'; ballM.visible = item === 'ball'; posterM.visible = item === 'poster'; me.userData.talk = 0 } else { const f = fans[w.o.cur]; if (f) { onceAt(f, ok ? (Math.random() < .5 ? 'jump' : 'happyG') : 'sigh', 0, 'idle'); expr(f, ok ? 'happy' : 'sad') } setTimeout(() => { held.visible = false }, 700) } };
  w.u = (dt, t) => {
    const sg = w.o.sign;
    fans.forEach((f, i) => { const u = f.userData, me2 = i === w.o.cur && !sg; u.nx = u.nx ?? (1 + i * .9); u.nx -= dt; if (u.nx <= 0 && u.name === 'idle') { u.nx = me2 ? 2.6 : 4 + Math.random() * 5; onceAt(f, me2 ? ['happyG', 'ack'][Math.random() * 2 | 0] : ['nod', 'happyG', 'think'][Math.random() * 3 | 0], 0, 'idle') } }); // real gesture clips only
    const f = fans[w.o.cur]; const tx = f ? f.position.x : 0;
    const tz = sg ? 1.0 : .3; me.position.z += (tz - me.position.z) * Math.min(1, dt * 3);
    me.position.x += (tx - me.position.x) * Math.min(1, dt * 2); const mv = Math.abs(tx - me.position.x) > .1;
    if (mv) walkA(me); else if (sg) play(me, 'phone', .3); else if (me.userData.name === 'phone' || me.userData.name === 'walk') idle(me);
    turnTo(me, mv ? (tx > me.position.x ? PI / 2 : -PI / 2) : 0, dt, 5);
    if (f) { held.position.set(f.position.x, 1.18, 1.42); held.rotation.set(-.5, PI, 0); ballM.rotation.y += dt * .3 }
    if (sg) { w.c.position.lerp(new THREE.Vector3(me.position.x + 1.3, 1.75, me.position.z - .9), Math.min(1, dt * 3)); w.c.lookAt(me.position.x, 1.15, 1.3) }
    else { w.c.position.lerp(new THREE.Vector3(me.position.x * .6 + .8, 1.7, -1.6), Math.min(1, dt * 3)); w.c.lookAt(me.position.x, 1.3, 2) }
  };
  return w;
}
