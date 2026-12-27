// People's voices in the streets: short local phrases, made with the open Kokoro-82M speech model (Apache-2.0). No recordings of real people.
// per city: id: [start, length, who says it]. walk/day/night = a passer-by, sell = any seller, a stall name = beside that stall, near = somebody the courier almost hit, thx = a happy customer
const LINES = {
  delhi: { n1: [0.15, 0.98, 'walk'], n2: [1.27, 1.12, 'walk'], chai: [2.53, 1.4, 'snack'], samosa: [4.07, 2.31, 'snack'], aao: [6.52, 1.7, 'cloth'], aao2: [8.35, 1.95, 'plastic'], phool: [10.44, 1.63, 'garland'], rick: [12.21, 1.85, 'walk'], hato: [14.2, 1.56, 'near'], hato2: [15.9, 1.34, 'near'], thx: [17.38, 0.92, 'thx'] },
  tokyo: { k1: [0.15, 1.04, 'day'], k2: [1.33, 0.96, 'day'], kb: [2.43, 0.95, 'night'], ir1: [3.52, 1.71, 'sell'], ir2: [5.37, 1.2, 'yatai'], ramen: [6.71, 1.64, 'yatai'], oi: [8.5, 0.83, 'walk'], sm: [9.47, 0.94, 'walk'], ab: [10.55, 0.75, 'near'], thx: [11.44, 1.37, 'thx'] },
  bangkok: { s1: [0.15, 1.15, 'walk'], s2: [1.44, 1.2, 'walk'], s3: [2.79, 1.16, 'walk'], m1: [4.08, 1.74, 'massage'], m2: [5.96, 1.66, 'massage'], mg: [7.76, 1.79, 'shake'], mg2: [9.69, 1.04, 'shake'], pt: [10.86, 1.39, 'padthai'], tt: [12.39, 1.35, 'walk'], hey: [13.88, 1.02, 'near'], thx: [15.04, 1.0, 'thx'] },
  paris: { bj: [0.15, 0.84, 'day'], bs: [1.13, 0.86, 'night'], cv: [2.13, 0.95, 'walk'], cr: [3.21, 1.73, 'crepe'], cf: [5.08, 1.3, 'cafe'], at: [6.53, 0.81, 'near'], thx: [7.48, 1.1, 'thx'] },
  london: { hl: [0.15, 1.11, 'walk'], al: [1.4, 1.38, 'walk'], lv: [2.92, 1.26, 'night'], fc: [4.31, 2.53, 'sell'], bs: [6.98, 1.84, 'walk'], oi: [8.95, 1.28, 'near'], thx: [10.37, 1.31, 'thx'] },
  rome: { bg: [0.15, 1.16, 'day'], bs: [1.45, 0.97, 'night'], ci: [2.56, 0.92, 'walk'], ge: [3.62, 1.98, 'sell'], cf: [5.74, 1.57, 'cafe'], an: [7.45, 1.45, 'walk'], pi: [9.04, 1.25, 'near'], thx: [10.43, 1.25, 'thx'] } };
const GAP = { delhi: [2.2, 4.5], bangkok: [2.8, 5.5], tokyo: [3, 6], paris: [4, 8], london: [4, 8], rome: [3.5, 7] };
export function makeVoices(A, city, S) {
  const L = LINES[city] || {}, ids = Object.keys(L), gap = GAP[city] || [4, 8], R = Math.random, last = [], live = []; let AC = null, bus = null, buf = null, asked = false, next = 0, nearT = 0;
  function load() { if (asked || !A.ctx) return; asked = true; AC = A.ctx; bus = AC.createGain(); bus.gain.value = (city === 'delhi' ? 2.3 : 1.7) * (A.vol || 1); bus.connect(AC.destination); next = AC.currentTime + 2.5;
    fetch('paris/v/' + city + '.mp3').then(r => r.ok ? r.arrayBuffer() : null).then(b => b && new Promise((ok, no) => AC.decodeAudioData(b, ok, no))).then(b => { buf = b || null; }).catch(() => { }); }
  // loudness and side follow the speaker while the courier rides past
  function place(v, c) { const dx = v.x - c.x, dz = v.z - c.z, d = Math.hypot(dx, dz), side = d > .5 ? (dx * -c.fz + dz * c.fx) / d : 0; v.g.gain.setTargetAtTime(v.vol / (1 + Math.pow(d / 9, 1.6)), AC.currentTime, .06); if (v.p) v.p.pan.setTargetAtTime(side * .75, AC.currentTime, .06); v.f.frequency.setTargetAtTime(Math.max(1600, 9000 - d * 260), AC.currentTime, .06); }
  function say(id, x, z, c, vol) { if (!buf || S.mute || !L[id]) return false; const [t0, d] = L[id], s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(), p = AC.createStereoPanner ? AC.createStereoPanner() : null, rate = .95 + R() * .11; s.buffer = buf; s.playbackRate.value = rate; f.type = 'lowpass'; f.frequency.value = 7000; g.gain.value = 0; s.connect(f).connect(g); (p ? (g.connect(p), p) : g).connect(bus);
    const v = { x, z, g, f, p, vol, s, id }; place(v, c); s.start(0, t0, d); s.onended = () => { const i = live.indexOf(v); if (i >= 0) live.splice(i, 1); (p || g).disconnect(); }; live.push(v); last.unshift(id); last.length = Math.min(last.length, 3); return true; }
  const pick = ks => { const a = ids.filter(i => ks.includes(L[i][2])), b = a.filter(i => !last.includes(i)); const q = b.length ? b : a; return q[(R() * q.length) | 0]; };
  // c: { mode, night, x, z, fx, fz (ears), walkers: [{ x, z }], stalls: [{ ty, x, z }] }
  function tick(c) { if (c.mode !== 'play') { if (live.length) for (const v of live) v.g.gain.setTargetAtTime(0, AC.currentTime, .05); return; } load(); if (!buf) return; for (const v of live) S.mute ? v.g.gain.setTargetAtTime(0, AC.currentTime, .03) : place(v, c); const now = AC.currentTime; if (now < next || S.mute) return;
    const spk = c.near(), W = spk.walkers, T = spk.stalls; if (!W.length && !T.length) { next = now + .6; return; } next = now + gap[0] + R() * (gap[1] - gap[0]);
    if (T.length && (R() < .6 || !W.length)) { const s = T[(R() * T.length) | 0], id = pick([s.ty]) || pick(['sell']); if (id) return say(id, s.x, s.z, c, 1); }
    if (W.length) { const w = W[(R() * W.length) | 0], id = pick(['walk', c.night ? 'night' : 'day', 'sell']); if (id) say(id, w.x, w.z, c, .9); } }
  // somebody jumps out of the way / a customer says thank you
  const shout = (kind, x, z, c) => { if (!buf) return false; const now = AC.currentTime; if (kind === 'near') { if (now < nearT) return false; nearT = now + 3; } next = Math.max(next, now + 2.5); return say(pick([kind]), x, z, c, 1.25); };
  return { tick, shout, ids, get ready() { return !!buf; }, live, say }; }
