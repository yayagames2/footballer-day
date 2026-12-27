import { THREE, PI, W, ctex } from './engine.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

/* Mixamo characters: ch38 = footballer in kit, ch28 = man in tracksuit, ch26 = woman (casual) */
export const MOD = {}, CLIPS = {};
export function setModels(models, clips) {
  Object.assign(MOD, models);
  clips.forEach(j => { const c = THREE.AnimationClip.parse(j); CLIPS[c.name] = c });
  for (const k in CLIPS) CLIPS[k].hipPos = CLIPS[k].tracks.some(t => t.name === 'Hips.position');
  const al = { talk: 'Talking', sitIdle: 'Sitting_Idle', sitTalk: 'Sitting_Talking', phone: 'Texting', jog: 'Jogging', squat: 'Air_Squat', pitch: 'offensive_idle', kick: 'kick_soccerball_2', pen: 'soccer_penalty_kick', strike: 'strike_foward_jog', tackle: 'soccer_tackle', trip: 'soccer_trip', fallen: 'fallen_idle', gk: 'goalkeeper_idle', gkSide: 'Goalkeeper_Sidestep', dive: 'goalkeeper_diving_save', dive2: 'goalkeeper_diving_save_2', catch: 'goalkeeper_catch', receive: 'receive_soccerball', header: 'header_soccerball', dance: 'Hip_Hop_Dancing', dance2: 'Wave_Hip_Hop_Dance', jump: 'Jump', rumba: 'Rumba_Dancing', breakdance: 'Breakdance_1990', cartwheel: 'Cartwheel', kipup: 'Kip_Up', run: 'runM', walk: 'walkM', angry: 'angryG', happyG: 'happyG', cocky: 'cockyG', nod: 'nodG', no: 'noG', ack: 'ackG', sigh: 'sighG', shift: 'shiftG', think: 'thinkG', dismiss: 'dismissG' };
  for (const k in al) if (CLIPS[al[k]]) CLIPS[k] = CLIPS[al[k]];
}
// skin = multiply tint over the original skin texture (white = original)
export const SKIN = [0xffffff, 0xf0d2b4, 0xd4a27a, 0x9a6a48, 0x6a4632];
export const HAIRC = [0xffffff, 0x8a6a50, 0xd9b070, 0x555555, 0x302018, 0xa0a0a0];
const UP = new THREE.Vector3(0, 1, 0);
const wp = b => b.getWorldPosition(new THREE.Vector3());

const shirtCache = {};
function shirtTex(base, o) {
  const key = [o.shirt, o.num, o.name, o.numCol].join('|'); if (shirtCache[key]) return shirtCache[key];
  const img = base.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'), s = c.width / 1024;
  g.fillStyle = '#' + new THREE.Color(o.shirt).getHexString(); g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = 'multiply'; g.drawImage(img, 0, 0); g.globalCompositeOperation = 'source-over';
  const px = g.getImageData(515 * s, 250 * s, 1, 1).data; g.fillStyle = `rgb(${px[0]},${px[1]},${px[2]})`; g.fillRect(526 * s, 182 * s, 86 * s, 126 * s);
  if (o.num !== undefined) {
    g.save(); g.translate(566 * s, 246 * s); g.scale(1, -1); g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `bold ${96 * s}px Arial`; g.lineWidth = 6 * s; g.strokeStyle = 'rgba(0,0,0,.3)'; g.strokeText(String(o.num), 0, 6 * s); g.fillStyle = o.numCol || '#ffffff'; g.fillText(String(o.num), 0, 6 * s);
    if (o.name) { g.font = `bold ${22 * s}px Heebo,Arial`; g.direction = 'rtl'; g.fillText(o.name, 0, -64 * s) }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.flipY = base.flipY; t.encoding = base.encoding; t.wrapS = base.wrapS; t.wrapT = base.wrapT; shirtCache[key] = t; return t;
}
function backTex(o) {
  const bg = '#' + new THREE.Color(o.shirt).getHexString();
  return ctex(128, 148, g => { g.fillStyle = bg; g.beginPath(); g.ellipse(64, 74, 64, 74, 0, 0, PI * 2); g.fill(); g.fillStyle = o.numCol || '#ffffff'; g.textAlign = 'center'; g.font = 'bold 18px Heebo,Arial'; g.direction = 'rtl'; g.fillText(o.name || '', 64, 24); g.font = 'bold 76px Arial'; g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeText(String(o.num), 64, 104); g.fillText(String(o.num), 64, 104) });
}

/* o: {kind:'player'|'coach'|'casual'|'woman', shirt, shorts, socks, boots, skin, hair, num, name, gloves, anim} */
export function person(o = {}) {
  o = Object.assign({ kind: 'player', shirt: 0xd62828, shorts: 0xffffff, socks: 0xd62828, skin: SKIN[0], hair: HAIRC[0] }, o);
  const model = o.kind === 'coach' ? 'ch28' : (o.kind === 'casual' || o.kind === 'woman') ? (o.kind === 'woman' || o.female ? 'ch26' : 'ch28') : 'ch38';
  const m = SkeletonUtils.clone(MOD[model].scene);
  const g = new THREE.Group(); g.add(m);
  m.traverse(q => {
    if (!q.isMesh) return; q.frustumCulled = false; q.castShadow = true; q.receiveShadow = true;
    q.material = q.material.clone(); const n = q.name; const M = q.material;
    if (/Body/i.test(n)) M.color.set(o.skin);
    else if (/Hair|lash/i.test(n)) M.color.set(o.hair);
    else if (model === 'ch38') {
      if (/Shirt/.test(n)) { if (M.map && M.map.image) { M.map = shirtTex(M.map, o); M.color.set(0xffffff) } else M.color.set(o.shirt) } else if (/Shorts/.test(n)) M.color.set(o.shorts); else if (/Socks/.test(n)) M.color.set(o.socks);
      else if (/Shoes/.test(n) && o.boots !== undefined && o.boots !== 0x151515) { M.map = null; M.color.set(o.boots); M.roughness = .35 }
    } else if (o.tint !== undefined && /Shirt|Hoody/.test(n)) { M.map = null; M.color.set(o.tint) }
    else if (o.pantsTint !== undefined && /Pants/.test(n)) { M.map = null; M.color.set(o.pantsTint) }
  });
  m.updateMatrixWorld(true);
  const b = {}; m.traverse(q => { if (q.isBone && !b[q.name]) b[q.name] = q });
  const put = (bone, mesh) => { m.add(mesh); mesh.updateMatrixWorld(true); bone.attach(mesh); return mesh };
  if (o.gloves && b.LeftHand) ['Left', 'Right'].forEach(S => { const h = b[S + 'Hand']; const gl = new THREE.Mesh(new THREE.SphereGeometry(.065, 12, 10), new THREE.MeshStandardMaterial({ color: o.gloves, roughness: .6 })); gl.scale.set(1.1, 1.5, .8); gl.position.copy(wp(h)).add(new THREE.Vector3(S === 'Left' ? .08 : -.08, 0, 0)); put(h, gl) });
  if (o.chain && b.Neck) { const np = wp(b.Neck); const ch = new THREE.Mesh(new THREE.TorusGeometry(.085, .012, 8, 28), new THREE.MeshStandardMaterial({ color: 0xffd34d, metalness: 1, roughness: .2 })); ch.rotation.x = PI / 2 - .35; ch.position.copy(np).add(new THREE.Vector3(0, -.06, .03)); put(b.Neck, ch) }
  if (o.watch && b.LeftHand) { const hp = wp(b.LeftHand), fp = wp(b.LeftForeArm); const wt = new THREE.Mesh(new THREE.TorusGeometry(.04, .014, 8, 20), new THREE.MeshStandardMaterial({ color: 0xffd34d, metalness: 1, roughness: .15 })); wt.position.copy(hp).lerp(fp, .12); wt.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), hp.clone().sub(fp).normalize()); put(b.LeftForeArm, wt) }
  if (o.capHat && b.Head) { const hp = wp(b.Head); const c = new THREE.Group(); const cm = new THREE.MeshStandardMaterial({ color: o.capHat, roughness: .7 }); const dome = new THREE.Mesh(new THREE.SphereGeometry(.105, 20, 10, 0, PI * 2, 0, PI / 2), cm); c.add(dome); const br = new THREE.Mesh(new THREE.BoxGeometry(.17, .012, .12), cm); br.position.set(0, .005, .1); c.add(br); c.position.copy(hp).add(new THREE.Vector3(0, .13, .01)); put(b.Head, c) }

  const mixer = new THREE.AnimationMixer(m);
  const u = { m, b, mixer, acts: {}, cur: null, name: null, o, sit: false, expr: 'smile', talk: 0, extra: null, model, hipBind: b.Hips ? b.Hips.position.clone() : null, rs: {} };
  g.userData = u;
  u.post = (dt, t) => {
    if (u.hipBind && u.cur && !CLIPS[u.name]?.hipPos) b.Hips.position.lerp(u.hipBind, Math.min(1, dt * 8));
    u.talk = Math.max(0, u.talk - dt);
    // real Mixamo clips for sitting / talking – no hand-made head or arm wobble
    const base = TALKS.includes(u.name) || !u.name;
    const tc = u.expr === 'shout' || u.expr === 'angry' ? 'angry' : (u.talkClip || 'talk');
    if (u.freeze) { } else if (u.sit && base) play(g, u.talk > 0 ? 'sitTalk' : 'sitIdle', .35);
    else if (!u.sit && base && u.name !== 'pitch') play(g, u.talk > 0 ? tc : 'idle', .4);
    else if (u.name === 'pitch' && u.talk > 0) play(g, tc, .4);
    if (u.extra) u.extra(dt, t);
  };
  play(g, o.anim || 'idle', 0); mixer.update(Math.random() * 3);
  W.chars.push(g);
  return g;
}
export const SIT = { LeftUpLeg: [-1.5, 0, 0], RightUpLeg: [-1.5, 0, 0], LeftLeg: [1.5, 0, 0], RightLeg: [1.5, 0, 0] };
export function play(p, name, fade = .25, ts = 1) {
  const u = p.userData, clip = CLIPS[name]; if (!clip) return; let a = u.acts[name]; if (!a) a = u.acts[name] = u.mixer.clipAction(clip);
  a.timeScale = ts; if (u.name === name) return;
  a.reset().setEffectiveWeight(1).fadeIn(fade).play(); if (u.cur) u.cur.fadeOut(fade); u.cur = a; u.name = name;
}
export function once(p, name, back = 'idle', ts = 1) { const u = p.userData; play(p, name, .15, ts); const a = u.acts[name]; a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; const d = CLIPS[name].duration / ts; clearTimeout(u.onceT); u.onceT = setTimeout(() => { if (u.name === name) play(p, back) }, d * 1000 - 150) }
// play a clip once starting part-way (e.g. right before the foot meets the ball)
export function onceAt(p, name, start = 0, back = 'idle', ts = 1) { const u = p.userData; if (!CLIPS[name]) return; play(p, name, .12, ts); const a = u.acts[name]; a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true; a.time = start; const d = (CLIPS[name].duration - start) / ts; clearTimeout(u.onceT); u.onceT = setTimeout(() => { if (u.name === name) play(p, back, .35) }, Math.max(.2, d - .2) * 1000) }
// world position of a bone at a given clip time (used to put the ball exactly under the kicking foot)
export function boneAt(p, name, time, bone) { const u = p.userData, prev = u.name; play(p, name, 0); const a = u.acts[name]; a.time = time; u.mixer.update(0); p.updateMatrixWorld(true); const v = u.b[bone].getWorldPosition(new THREE.Vector3()); a.stop(); u.name = null; u.cur = null; play(p, prev && prev !== name ? prev : 'idle', 0); return v }
export const CELEB = ['jump', 'dance', 'dance2', 'rumba', 'breakdance', 'cartwheel', 'kipup'];
export function bend(p, o) { const u = p.userData, b = u.b; if (!u.bent) u.bent = new Map(); for (const k in o) { const n = b[k]; if (!n) continue; const [x, y, z] = o[k]; if (!u.bent.has(n)) u.bent.set(n, n.quaternion.clone()); if (x) n.rotateX(x); if (y) n.rotateY(y); if (z) n.rotateZ(z) } }
// raise arms sideways (a≈1 shoulder level, 2.3 up)
export function arms(p, l, r = l) { bend(p, { LeftArm: [l, 0, 0], RightArm: [r, 0, 0] }) }
export const idle = p => play(p, 'idle');
export const runA = (p, sp = 1) => play(p, 'run', .2, Math.max(.6, Math.min(1.8, sp)));
export const walkA = (p, sp = 1) => play(p, 'walk', .2, sp);
// smooth 0..1 value per character (no popping)
export function ease(p, key, target, dt, rate = 4) { const r = p.userData.rs; const v = (r[key] ?? 0) + (target - (r[key] ?? 0)) * Math.min(1, dt * rate); r[key] = v; return v }
// turn smoothly by the shortest way
export function turnTo(p, ang, dt, rate = 6) { let d = ang - p.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); p.rotation.y += d * Math.min(1, dt * rate) }
export function expr(p, e) { p.userData.expr = e }
const TALKS = ['idle', 'talk', 'sitIdle', 'sitTalk', 'pitch', 'angry', 'happyG', 'ack', 'think', 'nod', 'sigh', 'cocky'];
export function talk(p, sec = 2) { const u = p.userData; if (u.talk <= 0) u.talkClip = u.expr === 'happy' ? ['happyG', 'talk', 'ack'][Math.random() * 3 | 0] : u.expr === 'sad' ? 'sigh' : ['talk', 'talk', 'think', 'ack'][Math.random() * 4 | 0]; u.talk = sec }
export function look(p, y, x = 0) { bend(p, { Head: [x, y, 0] }) }

/* ready-made cast */
export const TEAMC = { shirt: 0xd62828, shorts: 0xffffff, socks: 0xd62828 };
export function teammate(id) {
  const P = {
    dani: { name: 'דני', num: 1, shirt: 0x2a9d4b, socks: 0x2a9d4b, shorts: 0x222222, gloves: 0xff7a00, skin: SKIN[2], hair: HAIRC[4] },
    alon: { name: 'אלון', num: 4, ...TEAMC, skin: SKIN[1], hair: HAIRC[1] },
    jimmy: { name: "ג'ימי", num: 9, ...TEAMC, skin: SKIN[4], hair: HAIRC[4] },
    moshe: { name: 'מוחמד', num: 5, ...TEAMC, skin: SKIN[3], hair: HAIRC[4] },
    yossi: { name: 'יוסי', num: 7, ...TEAMC, skin: SKIN[0], hair: HAIRC[2] },
    avi: { name: 'אבי', num: 8, ...TEAMC, skin: SKIN[1], hair: HAIRC[5] },
  }[id];
  return person(P);
}
export function coachP() { return person({ kind: 'coach', capHat: 0x111111 }) }
export function casual(i) {
  const shirts = [0xd62828, 0xffffff, 0xf5c400, 0x1d3557, 0xe76f51, 0x2a9d8f, 0xd62828];
  const woman = i % 2 === 0;
  return person({ kind: woman ? 'woman' : 'casual', tint: shirts[i % shirts.length], pantsTint: woman ? undefined : [0x2b3a55, 0x6b4f3a, 0x333333][i % 3], skin: SKIN[i % SKIN.length], hair: HAIRC[i % 4], anim: i % 3 === 0 ? 'phone' : 'idle' });
}
