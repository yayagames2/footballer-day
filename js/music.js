// Generative background music – a small WebAudio band (drums, bass, chords, lead) whose tempo and feel follow the moment
import { ac } from './engine.js';
const MOODS = {
  calm:  { bpm: 78,  key: 57, prog: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], drums: 'soft', lead: .25, vol: .12 },
  home:  { bpm: 88,  key: 55, prog: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], drums: 'lofi', lead: .35, vol: .12 },
  train: { bpm: 118, key: 52, prog: [[0, 3, 7], [8, 12, 15], [3, 7, 10], [10, 14, 17]], drums: 'pop', lead: .45, vol: .13 },
  match: { bpm: 136, key: 50, prog: [[0, 3, 7], [10, 14, 17], [8, 12, 15], [7, 11, 14]], drums: 'drive', lead: .6, vol: .14 },
  party: { bpm: 124, key: 53, prog: [[0, 3, 7, 10], [5, 8, 12, 15], [8, 12, 15], [7, 10, 14]], drums: 'house', lead: .55, vol: .15 },
  night: { bpm: 66,  key: 48, prog: [[0, 4, 7, 11], [5, 9, 12, 16]], drums: 'none', lead: .15, vol: .09 },
  tense: { bpm: 100, key: 49, prog: [[0, 3, 7], [1, 5, 8], [0, 3, 7], [11, 14, 17]], drums: 'soft', lead: .2, vol: .11 },
};
let on = true, mood = null, out = null, timer = null, step = 0, nextT = 0;
try { on = localStorage.getItem('fbday-music') !== '0' } catch (e) { }
const f = n => 440 * Math.pow(2, (n - 69) / 12);
function bus() { const a = ac(); if (!out) { out = a.createGain(); out.gain.value = 0; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; out.connect(lp); lp.connect(a.destination) } return out }
function note(t, freq, dur, type, vol, attack = .01) { const a = ac(), o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g); g.connect(bus()); o.start(t); o.stop(t + dur + .05) }
function noise(t, dur, vol, hp) { const a = ac(), b = a.createBuffer(1, a.sampleRate * dur, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = a.createBufferSource(); s.buffer = b; const fl = a.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = hp; const g = a.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(bus()); s.start(t) }
function kick(t, v) { const a = ac(), o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + .14); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g); g.connect(bus()); o.start(t); o.stop(t + .25) }
function tick() {
  const a = ac(), m = MOODS[mood]; if (!m) return; const spb = 60 / m.bpm / 4; // 16th notes
  while (nextT < a.currentTime + .25) {
    const t = nextT, s = step % 16, bar = Math.floor(step / 16) % m.prog.length, ch = m.prog[bar], d = m.drums;
    if (d !== 'none') {
      if ((d === 'house' || d === 'drive') ? s % 4 === 0 : (s === 0 || s === 10 || (d === 'pop' && s === 8))) kick(t, d === 'soft' ? .35 : .6);
      if ((s === 4 || s === 12) && d !== 'soft') noise(t, .14, d === 'lofi' ? .12 : .2, 1500);
      if (s % 2 === 0 || d === 'drive') noise(t, .04, d === 'house' && s % 4 === 2 ? .12 : .045, 7000);
    }
    if (s % 4 === 0 || (m.bpm > 110 && s % 2 === 0)) note(t, f(m.key - 12 + ch[0] + (s === 12 && m.bpm > 110 ? 7 : 0)), spb * 3.5, 'triangle', .22);
    if (s === 0 || (s === 8 && m.bpm > 100)) ch.forEach((n, i) => note(t + i * .012, f(m.key + 12 + n), spb * (m.bpm > 100 ? 7 : 15), 'sine', .05, .04));
    if (Math.random() < m.lead * (s % 2 ? .35 : 1) && s % 2 === 0) { const n = ch[Math.random() * ch.length | 0] + (Math.random() < .3 ? 12 : 0); note(t, f(m.key + 24 + n), spb * 2.5, m.bpm > 110 ? 'square' : 'triangle', m.bpm > 110 ? .025 : .045) }
    nextT += spb; step++;
  }
}
export function setMood(m) {
  if (m === mood) return; mood = m; if (!on) return;
  try { const a = ac(); const g = bus().gain; g.cancelScheduledValues(a.currentTime); g.setTargetAtTime(0, a.currentTime, .15);
    setTimeout(() => { if (mood !== m || !on) return; step = 0; nextT = ac().currentTime + .05; bus().gain.setTargetAtTime(MOODS[m] ? MOODS[m].vol : 0, ac().currentTime, .6) }, 400);
    if (!timer) timer = setInterval(() => { try { if (on && ac().state === 'running') tick() } catch (e) { } }, 60);
  } catch (e) { }
}
export function musicOn() { return on }
export function setMusic(v) { on = v; try { localStorage.setItem('fbday-music', v ? '1' : '0') } catch (e) { } if (!v) { try { bus().gain.setTargetAtTime(0, ac().currentTime, .1) } catch (e) { } } else { const m = mood; mood = null; setMood(m || 'home') } }
// browsers only allow sound after a tap
addEventListener('pointerdown', () => { try { const a = ac(); if (a.state !== 'running') a.resume() } catch (e) { } }, { passive: true });
