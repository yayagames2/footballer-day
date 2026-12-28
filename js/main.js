import { THREE, PI, R, GFX, setGfx, DBG, $, ov, ui, W, ball, label, ctex, tone, whistle, win, fail, roar, click, shutter, readMove, joystick, input } from './engine.js';
import { setModels, person, play, once, onceAt, CLIPS, CELEB, bend, expr, talk, idle, runA, walkA, look, ease, turnTo, teammate, coachP, casual, TEAMC, SKIN, HAIRC } from './chars.js';
import * as WD from './worlds.js';
import { TEAMS, fixtures, FOODS, DRILLS, MATE_TALK, COACH_TALK, EVENTS, PRESS } from './data.js';
import { setMood, setMusic, musicOn } from './music.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ================= state ================= */
const S = {};
const DAYS = [{ n: 'ראשון', t: 'train' }, { n: 'שלישי', t: 'train' }, { n: 'חמישי', t: 'train', pre: 1 }, { n: 'שבת', t: 'match' }];
const TRAIN = 8 * 60 + 45, HUB_END = 13 * 60, WEEKS = 7;
const rnd = a => a[Math.random() * a.length | 0];
const shuffle = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
const clamp = v => Math.max(0, Math.min(100, v));
const fmt = t => String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(Math.round(t % 60)).padStart(2, '0');
const ICON = { energy: '⚡', fitness: '💪', form: '📈', morale: '😊', coach: '🧑‍🏫', team: '🤝', fans: '📣', money: '₪' };
const NM = { energy: 'אנרגיה', fitness: 'כושר', form: 'כושר משחק', morale: 'מצב רוח', coach: 'אמון המאמן', team: 'כימיה', fans: 'אוהדים', money: 'כסף' };
const DEF_LOOK = { name: '', num: 10, skin: SKIN[0], hair: HAIRC[0], boots: 0x151515 };
const lk = () => Object.assign({}, TEAMC, S.look || DEF_LOOK, { kind: 'player', watch: S.own && S.own.watch, chain: S.own && S.own.chain });
function setTeam(n) { TEAMS[0].n = n; WD.CFG.team = n }
const oppTeam = () => TEAMS[S.match ? S.match.opp : nextOpp()];
function nextOpp() { const r = Math.min(S.week, WEEKS) - 1; const p = S.fx[r].find(p => p.includes(0)); return p[0] === 0 ? p[1] : p[0] }

function newCareer(look, keep, team) {
  const old = keep ? { money: S.money, fans: S.fans, own: S.own || {}, teamName: S.teamName, salary: S.salary, leagueNames: S.leagueNames, season: (S.season || 1) + 1, totalGoals: (S.totalGoals || 0) + (S.goals || 0) } : { money: 5000, fans: 40, own: {}, teamName: team || 'הפועל גדרה', season: 1, totalGoals: 0 };
  Object.keys(S).forEach(k => delete S[k]);
  Object.assign(S, { look, week: 1, day: 0, absDay: 0, time: 420, energy: 75, fitness: 60, form: 50, morale: 65, coach: 55, team: 55, goals: 0, assists: 0, apps: 0, ratings: [], wins: 0, draws: 0, losses: 0, flags: {}, news: [], injury: 0, susp: 0, table: TEAMS.map(() => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 })), fx: fixtures(), results: [] }, old);
  if (keep) { TEAMS.forEach((t, i) => { if (i) t.str = Math.max(60, Math.min(82, t.str + Math.round((Math.random() - .5) * 6))) }) }
  setTeam(S.teamName);
}
function saveG() { try { localStorage.setItem('fbday-career', JSON.stringify(S)) } catch (e) { } }
function loadG() { try { return JSON.parse(localStorage.getItem('fbday-career')) } catch (e) { return null } }

/* ================= UI helpers ================= */
function hud() {
  $('#clock').textContent = fmt(S.time || 420);
  $('#dayl').textContent = S.week ? `שבוע ${Math.min(S.week, WEEKS)} · ${DAYS[S.day || 0].n} · ₪${(S.money || 0).toLocaleString()}` : 'קריירה';
  ['energy', 'fitness', 'coach', 'fans'].forEach(k => $('#f-' + k).style.width = (S[k] ?? 50) + '%');
}
function addTime(m) { S.time += m; hud() }
let popN = 0;
function pop(t, c) { const d = document.createElement('div'); d.className = 'pop'; d.textContent = t; d.style.color = c; d.style.top = (22 + (popN++ % 4) * 9) + '%'; ov.appendChild(d); setTimeout(() => d.remove(), 1500) }
function mod(k, v) {
  if (!v) return; if (k === 'money') S.money += v; else S[k] = clamp((S[k] ?? 50) + v); hud();
  pop((v > 0 ? '+' : '') + (k === 'money' ? v.toLocaleString() + ' ₪' : v + ' ' + ICON[k] + ' ' + NM[k]), v > 0 ? '#7f7' : '#ff6b6b');
}
function fx(e) { if (!e) return; let i = 0; for (const k in e) { const v = e[k]; setTimeout(() => mod(k, v), i++ * 220) } }
function overlay(h) { ov.innerHTML = h || '' }
function ovAdd(h) { ov.insertAdjacentHTML('beforeend', h) }
function mk(t, c) { const b = document.createElement('button'); b.className = 'btn ' + (c || ''); b.innerHTML = t; return b }
function btns(list, text) { ui.innerHTML = text ? '<div class="msg">' + text + '</div>' : ''; let used = false; list.forEach(o => { if (!o) return; const b = mk(o.t, o.c); if (o.dis) b.disabled = true; b.onclick = () => { if (used) return; used = true; click(); o.f(); if (b.isConnected) setTimeout(() => { if (b.isConnected) used = false }, 350) }; ui.appendChild(b) }) }
const talkHTML = (av, name, shake) => `<div class="talk"><div class="av ${shake ? 'shake' : ''}">${av}</div><div class="bub"><div class="name">${name}</div><div id="bt"></div></div></div>`;
/* ---------- narration (Hebrew text-to-speech, toggled with 🔊) ---------- */
let NARR = true; try { NARR = localStorage.getItem('fbday-narr') !== '0' } catch (e) { }
const SPK = window.speechSynthesis;
function heVoice() { const vs = SPK ? SPK.getVoices() : []; return vs.find(v => /^he|^iw/i.test(v.lang)) || null }
function narr(t, o = {}) {
  if (!NARR || !SPK) return;
  const s = String(t).replace(/<[^>]+>/g, ' ').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}]/gu, '').replace(/[״"]/g, '').replace(/\s+/g, ' ').trim();
  if (!s) return; const u = new SpeechSynthesisUtterance(s); u.lang = 'he-IL'; const v = heVoice(); if (v) u.voice = v;
  u.rate = o.rate || 1.05; u.pitch = o.pitch || 1; u.volume = 1; if (!o.queue) SPK.cancel(); SPK.speak(u);
}
function say(t, ch, sec) { const e = $('#bt'); if (e) e.textContent = t; if (ch) talk(ch, sec || Math.min(3.5, .6 + t.length * .045)); const k = ch && ch.userData && ch.userData.o ? ch.userData.o.kind : ''; narr(t, { pitch: k === 'coach' ? .75 : k === 'woman' ? 1.35 : 1.1, rate: k === 'coach' ? .98 : 1.08 }) }
function card(av, who, title, text) { narr(title + '. ' + String(text).replace(/<[^>]+>/g, ' ')); overlay(`<div class="card"><div class="ic">${av}</div><div class="w">${who}</div><div class="t">${title}</div><p>${text}</p></div>`) }
function bigText(t, col = '#fff', ms = 1600) { narr(t, { rate: 1.15, pitch: 1.1 }); const d = document.createElement('div'); d.className = 'bigtxt'; d.style.color = col; d.textContent = t; ov.appendChild(d); setTimeout(() => d.remove(), ms) }
function choice(list, text, done) { btns(list.map(c => ({ t: c.t, c: c.c, f: () => done(c) })), text) }
let ringT = null;
function ring(f = 1200) { if (ringT) return; ringT = setInterval(() => { tone(f, .08); setTimeout(() => tone(f, .08), 150) }, 900) }
function stopRing() { clearInterval(ringT); ringT = null; if (W.o) { W.o.shake = false; W.o.ring = false } }
function wait(ms) { return new Promise(r => setTimeout(r, ms)) }
function cont(t, f, c = 'go') { btns([{ t, c, f }]) }

/* modal: table + stats */
function standings() { return S.table.map((r, i) => ({ ...r, i })).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf) }
function tableHTML() {
  return `<table><tr><th>#</th><th>קבוצה</th><th>מש׳</th><th>נ</th><th>ת</th><th>ה</th><th>שערים</th><th>נק׳</th></tr>` + standings().map((r, k) => `<tr class="${r.i === 0 ? 'me' : ''}"><td>${k + 1}</td><td>${TEAMS[r.i].n}</td><td>${r.p}</td><td>${r.w}</td><td>${r.d}</td><td>${r.l}</td><td style="direction:ltr">${r.gf}-${r.ga}</td><td><b>${r.pts}</b></td></tr>`).join('') + `</table>`;
}
function statsHTML() {
  const avg = S.ratings.length ? (S.ratings.reduce((a, b) => a + b, 0) / S.ratings.length).toFixed(1) : '-';
  const it = [['⚽ שערים', S.goals], ['🅰️ בישולים', S.assists], ['👕 הופעות', S.apps], ['⭐ ציון ממוצע', avg], ['₪ כסף', S.money.toLocaleString()], ['📈 כושר משחק', S.form], ['😊 מצב רוח', S.morale], ['🤝 כימיה', S.team], ['💪 כושר', S.fitness]];
  return `<div class="stats">${it.map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('')}</div>`;
}
function openModal(h) { $('#mbox').innerHTML = h + '<button class="btn go" id="mclose" style="width:100%;margin-top:10px">סגור</button>'; $('#modal').style.display = 'flex'; $('#mclose').onclick = () => { $('#modal').style.display = 'none' } }
function narrLbl() { return NARR ? '🔊 קריינות: פועלת (לחץ לכיבוי)' : '🔇 קריינות: כבויה (לחץ להפעלה)' }
function setNarr(v) { NARR = v; try { localStorage.setItem('fbday-narr', NARR ? '1' : '0') } catch (e) { } const nb = $('#nbtn'); if (nb) nb.textContent = NARR ? '🔊' : '🔇'; if (NARR) narr('הקריינות פועלת'); else if (SPK) SPK.cancel(); pop(NARR ? '🔊 קריינות פועלת' : '🔇 קריינות כבויה', '#fff') }
{ const nb = $('#nbtn'); nb.textContent = NARR ? '🔊' : '🔇'; nb.onclick = () => setNarr(!NARR) }
{ const gb = $('#gbtn'); const upd = () => gb.style.opacity = GFX.hi ? 1 : .45; upd(); gb.onclick = () => { setGfx(!GFX.hi); upd(); pop(GFX.hi ? '✨ גרפיקה גבוהה' : '🔋 גרפיקה חסכונית', '#fff') } }
{ const mb = $('#mbtn'); const upd = () => mb.textContent = musicOn() ? '🎵' : '🔕'; upd(); mb.onclick = () => { setMusic(!musicOn()); upd(); pop(musicOn() ? '🎵 מוזיקה פועלת' : '🔕 מוזיקה כבויה', '#fff') } }
if (SPK) { SPK.getVoices(); SPK.onvoiceschanged = () => SPK.getVoices() }
$('#tbtn').onclick = () => { if (!S.week) return; openModal(`<h3 style="margin:4px 0">טבלת הליגה – עונה ${S.season}</h3>${tableHTML()}<h3 style="margin:12px 0 4px">${S.look.name} #${S.look.num} · ${TEAMS[0].n}</h3>${statsHTML()}<div class="row" style="margin-top:8px"><input class="nm" id="nnum" type="number" min="1" max="99" value="${S.look.num}" aria-label="מספר חדש"><button class="btn gold" id="setnum">✏️ לשנות מספר</button></div>${Object.keys(S.own || {}).length ? '<div class="small" style="margin-top:8px">הרכוש שלך: ' + SHOP.filter(i => S.own[i.id]).map(i => i.e + ' ' + i.n).join(' · ') + '</div>' : ''}`); $('#setnum').onclick = () => { const n = Math.max(1, Math.min(99, parseInt($('#nnum').value) || S.look.num)); S.look.num = n; saveG(); $('#setnum').textContent = '✔ המספר עכשיו ' + n } };

/* ================= title + creator ================= */
function titleScreen() { setMood('match');
  stopRing(); WD.wTitle(lk());
  overlay(`<div class="tcard"><h1>יום בחיי כדורגלן</h1><p>עונה שלמה בליגה. כל החלטה שלך – מה אוכלים, מתי ישנים, מה אומרים למאמן ולעיתונאים – משפיעה על המקום של הקבוצה בטבלה.</p></div>`);
  const sv = loadG();
  btns([sv && sv.week ? { t: `▶ להמשיך קריירה (שבוע ${Math.min(sv.week, WEEKS)})`, c: 'go big', f: () => { Object.assign(S, sv); S.own = S.own || {}; if (S.leagueNames) S.leagueNames.forEach((n, i) => { if (TEAMS[i]) TEAMS[i].n = n }); setTeam(S.teamName || 'הפועל גדרה'); hud(); startDay() } } : null, { t: '⭐ קריירה חדשה', c: sv && sv.week ? '' : 'go big', f: creator }, { t: narrLbl(), f: () => { setNarr(!NARR); titleScreen() } }, { t: musicOn() ? '🎵 מוזיקה: פועלת (לחץ לכיבוי)' : '🔕 מוזיקה: כבויה (לחץ להפעלה)', f: () => { setMusic(!musicOn()); titleScreen() } }]);
}
function creator() { setMood('home');
  const L = Object.assign({}, DEF_LOOK);
  WD.wCreator(Object.assign({}, TEAMC, L));
  overlay('<div class="cap">צור את השחקן שלך</div>');
  const draw = () => {
    ui.innerHTML = '';
    ui.insertAdjacentHTML('beforeend', `<div class="small">שם השחקן</div><input class="nm" id="pname" maxlength="12" value="${L.name}" placeholder="כתוב את השם שלך" aria-label="שם השחקן"><div class="small">שם הקבוצה שלך</div><input class="nm" id="tname" maxlength="16" value="${L.team || 'הפועל גדרה'}" aria-label="שם הקבוצה"><div class="small">מספר על הגב (1–99)</div><input class="nm" id="pnum" type="number" inputmode="numeric" min="1" max="99" value="${L.num}" aria-label="מספר">`);
    const sync = () => { L.name = $('#pname').value.trim().slice(0, 12); L.team = ($('#tname').value || 'הפועל גדרה').trim().slice(0, 16); L.num = Math.max(1, Math.min(99, parseInt($('#pnum').value) || L.num)) };
    $('#pnum').onchange = () => { sync(); W.o.rebuild(Object.assign({}, TEAMC, L)); W.o.back = true };
    $('#pname').onchange = () => { sync(); W.o.rebuild(Object.assign({}, TEAMC, L)) };
    const sec = (title, items, key, render) => { ui.insertAdjacentHTML('beforeend', `<div class="small">${title}</div>`); const d = document.createElement('div'); d.className = 'opt'; items.forEach(v => { const b = mk(render(v), L[key] === (v[0] ?? v) ? 'sel' : ''); b.onclick = () => { sync(); L[key] = v[0] ?? v; W.o.rebuild(Object.assign({}, TEAMC, L)); draw() }; d.appendChild(b) }); ui.appendChild(d) };
    const SW = ['#f0c8a0', '#e2b38c', '#c08a60', '#8a5a3a', '#5c3a24'];
    sec('צבע עור', SKIN, 'skin', v => `<span style="display:inline-block;width:22px;height:22px;border-radius:50%;background:${SW[SKIN.indexOf(v)]}"></span>`);
    sec('נעליים', [0x151515, 0xffffff, 0xff2fa0, 0x00e0ff, 0xffd400, 0x7cff00], 'boots', v => `<span style="display:inline-block;width:26px;height:14px;border-radius:6px;background:#${v.toString(16).padStart(6, '0')}"></span>`);
    const r = document.createElement('div'); r.className = 'row';
    const bb = mk('🔄 גב', ''); bb.onclick = () => { W.o.back = !W.o.back }; r.appendChild(bb);
    const go = mk('לחתימה על החוזה ✍️', 'go'); go.onclick = () => { sync(); if (!L.name) { pop('✍️ צריך לכתוב שם לשחקן', '#ffcc33'); const f = $('#pname'); f.focus(); f.style.outline = '2px solid #ffcc33'; return } const team = L.team; delete L.team; newCareer(L, false, team); contract() }; r.appendChild(go);
    ui.appendChild(r);
  };
  draw();
}
function contract() { setMood('home');
  WD.wOffice(lk()); const c = W.o.coach; play(c, 'agree');
  overlay(`<div class="contract"><div class="ch">חוזה שחקן מקצועי</div><div class="cb"><b>${TEAMS[0].n}</b> (להלן: ״המועדון״) ו-<b>${S.look.name}</b> (להלן: ״השחקן״) מסכימים:<br>1. השחקן ילבש את חולצה מספר <b>${S.look.num}</b>.<br>2. משכורת שבועית: <b>₪8,000</b> + בונוס ניצחון ₪3,000 + ₪1,500 לכל שער.<br>3. השחקן מתחייב להגיע לאימונים בזמן, לאכול נכון ולייצג את המועדון בכבוד.<br>4. קנסות: איחור ₪500 · הברזה ₪2,000 · כרטיס אדום ₪3,000.</div><div class="sl">חתימת השחקן:</div><canvas id="sig2"></canvas></div>`);
  const cv = $('#sig2'); const r = cv.getBoundingClientRect(); cv.width = r.width * 2; cv.height = r.height * 2; const g = cv.getContext('2d'); g.lineWidth = 5; g.lineCap = 'round'; g.strokeStyle = '#1a237e';
  let len = 0, down = false, lx = 0, ly = 0;
  cv.onpointerdown = e => { down = true; cv.setPointerCapture(e.pointerId); const b = cv.getBoundingClientRect(); lx = (e.clientX - b.left) * 2; ly = (e.clientY - b.top) * 2 };
  cv.onpointermove = e => { if (!down) return; const b = cv.getBoundingClientRect(); const x = (e.clientX - b.left) * 2, y = (e.clientY - b.top) * 2; g.beginPath(); g.moveTo(lx, ly); g.lineTo(x, y); g.stroke(); len += Math.hypot(x - lx, y - ly); lx = x; ly = y; const s = $('#signbtn'); if (s && len > 300) s.disabled = false };
  cv.onpointerup = () => down = false;
  btns([{ t: '✍️ חתום על הסכם', c: 'go big', f: () => { } }], 'חתום עם האצבע על החוזה');
  const sb = ui.querySelector('.btn'); sb.id = 'signbtn'; sb.disabled = true;
  sb.onclick = () => { click(); [0, 150, 380, 600, 900].forEach(d => setTimeout(shutter, d)); ovAdd('<div class="flash"></div>'); roar(1.5, .15); win(); setTimeout(() => { overlay(`<div class="bigtxt" style="font-size:34px">חתמת ב${TEAMS[0].n}! ✍️🎉</div>`); expr(c, 'happy'); play(c, 'agree'); cont('לחדר ההלבשה ⚽', intro) }, 700) };
}
function intro() {
  WD.wLocker(lk(), ['alon', 'jimmy', 'dani']); W.o.focus = 'coach';
  overlay(talkHTML('🧑‍🏫', 'המאמן רוני'));
  say(`${S.look.name}, ברוך הבא ל${TEAMS[0].n}! יש לנו 7 משחקים בעונה. האימונים ב-${fmt(TRAIN)} – ואני לא סובל איחורים. מה שתעשה מחוץ למגרש ישפיע עליו. מוכן?`, W.o.ppl.coach, 5);
  cont('מוכן! 💪', () => { hud(); startDay() });
}

/* ================= daily loop ================= */
function startDay() { setMood('calm');
  const d = DAYS[S.day]; if (d) narr(`בוקר טוב ${S.look.name}. יום ${d.n}, שבוע ${S.week}.`);
  S.today = { done: {}, mates: shuffle(Object.keys(MATE_TALK)).slice(0, 2), drill: DRILLS[(S.absDay + S.week) % DRILLS.length], hubEv: 0 }; S.snz = 0;
  S.time = 420; hud(); saveG();
  if (S.hangover) { const hv = S.hangover; S.hangover = 0; S.energy = clamp(S.energy - (hv > 1 ? 25 : 15)); S.form = clamp(S.form - hv * 2); hud(); saveG(); setTimeout(() => { bigText('🥱 קמת עייף אחרי המועדון...', '#ffcc33'); pop(`⚡ אנרגיה -${hv > 1 ? 25 : 15}`, '#ff6b6b') }, 1200) }
  if (S.injury > 0 && d.t !== 'match') { return injuredDay() }
  if (d.t === 'match') return matchMorning();
  let mv = null; if (S.absDay > 0) { const r = Math.random(); mv = r < .18 ? 'noalarm' : r < .32 ? 'early' : r < .47 ? 'rain' : r < .58 ? 'ride' : null }
  S.today.mv = mv; if (mv === 'noalarm') S.time = 470;
  bedroom();
}
function bedroom(note) {
  if (!W.o || W.o.upT === undefined || !W.o.me || W.o.night !== false) { WD.wBed(lk(), false); W.o.night = false }
  const mv = S.today.mv;
  if (mv === 'early') { W.o.upT = 1; overlay('<div class="cap">☀️ קמת לפני השעון – מלא אנרגיה!</div>'); mod('energy', 8); return cont('לרדת למטבח 🍳', kitchen) }
  overlay(`<div class="cap">${note || (mv === 'noalarm' ? '😱 השעון לא צלצל! השעה ' + fmt(S.time) : `יום ${DAYS[S.day].n}, ${fmt(S.time)} – השעון מצלצל ⏰`)}</div>`);
  if (mv !== 'noalarm') { W.o.shake = true; ring() }
  const l = [{ t: 'לקום מהמיטה 💪', c: 'go', f: getUp }];
  if ((S.snz || 0) < 2 && mv !== 'noalarm') l.push({ t: 'עוד 5 דקות... 😴', f: () => { S.snz = (S.snz || 0) + 1; addTime(10); bedroom(S.snz == 1 ? 'אמרת 5 דקות... עברו 10 😅' : 'שוב נרדמת! עכשיו ממהרים 😬'); mod('energy', 4) } });
  l.push({ t: '⏩ לדלג ישר למשחק בשבת', c: 'bad', f: skipToMatch });
  btns(l);
}
function getUp() {
  let n = 0; const need = S.energy < 40 ? 14 : 9;
  overlay('<div class="cap">הקש מהר כדי לקום' + (need > 10 ? ' (אתה עייף!)' : '') + '</div>');
  ui.innerHTML = '<div class="prog"><div id="pg"></div></div>';
  const b = mk('קום! קום! 👆', 'go big');
  b.onpointerdown = e => { e.preventDefault(); if (n >= need) return; n++; tone(300 + n * 40, .05); $('#pg').style.width = n / need * 100 + '%'; W.o.upT = n / need; if (n >= need) { stopRing(); win(); S.snz = 0; addTime(5); W.o.upT = 1; ui.innerHTML = ''; const bo = W.o; setTimeout(() => { if (W.o === bo) kitchen() }, 2900) } };
  ui.appendChild(b);
}
function skipToMatch() {
  const days = 3 - S.day; const pen = { coach: -5 * days, form: -4 * days, fitness: -3 * days, team: -2 * days };
  card('⏩', 'דילוג ישר למשחק', `לדלג על ${days} ימי אימון?`, `מי שמדלג משלם: ${-pen.coach} נקודות אמון מאמן, ${-pen.form} כושר משחק, ${-pen.fitness} כושר גופני ו-${-pen.team} כימיה עם הקבוצה.`);
  btns([{ t: '⏩ כן, ישר לשבת', c: 'bad', f: () => { stopRing(); fx(pen); S.flags.skipped = 1; S.absDay += days; S.day = 3; setTimeout(startDay, 900) } }, { t: 'לא, אני מתאמן', c: 'go', f: () => bedroom() }]);
}
function dueNews() { const n = S.news.filter(x => x.day <= S.absDay); S.news = S.news.filter(x => x.day > S.absDay); return n }
function showNews(items, then) {
  if (!items.length) return then();
  const it = items.shift();
  const img = 1; setTimeout(() => { const el = document.getElementById('nph'); if (!el) return; try { if (W.u) W.u(0.016, 1); W.c.updateMatrixWorld(); R.render(W.s, W.c); const s = R.domElement, cw = el.width = 600, ch = el.height = 240, sc2 = Math.max(cw / s.width, ch / s.height), w2 = cw / sc2, h2 = ch / sc2; el.getContext('2d').drawImage(s, (s.width - w2) / 2, (s.height - h2) * .4, w2, h2, 0, 0, cw, ch) } catch (e) { } }, 450);
  const st = S.table ? [...S.table.map((r, i) => ({ i, ...r }))].sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga)) : [];
  const pos = st.findIndex(r => r.i === 0) + 1;
  const reps = ['רון כהן', 'מיכל לוי', 'אבי שגב', 'נועה בר'], tags = ['בלעדי', 'סערה במועדון', 'רכילות ספורט', 'דרמה'];
  const lead = it.x, more = `בסביבת ${S.look.name} מסרבים להגיב, אבל במועדון ${TEAMS[0].n} כבר מדברים על הנושא בחדר ההלבשה. גורם בקבוצה אמר ל״ספורט היום״ כי ״כולם מחכים לראות איך הוא יגיב על הדשא בשבת״. האוהדים ברשתות חלוקים – חלקם מגנים, וחלקם דורשים לתת לו צ׳אנס.`;
  overlay(`<div class="news"><div class="top"><span>גיליון ${1200 + S.absDay}</span><span>${DAYS[S.day].n} · שבוע ${S.week}</span><span>מחיר: 8 ₪</span></div>
   <div class="mast">ספורט היום<small>העיתון של הכדורגל הישראלי</small></div><div class="rule"></div>
   <span class="kick">${rnd(tags)}</span><h2>${it.h}</h2><div class="sub">כל הפרטים, התגובות ומה זה אומר על ${TEAMS[0].n} לקראת המשחק הבא</div>
   ${img ? `<canvas class="ph" id="nph"></canvas><div class="cap2">📷 ${S.look.name} (מס׳ ${S.look.num || 10}) · צילום: סוכנות ספורט</div>` : ''}
   <div class="cols"><div class="by">מאת ${rnd(reps)}</div><p>${lead}</p><p>${more}</p>
   <div class="side"><b>📊 טבלת הליגה</b>${TEAMS[0].n} במקום ${pos || '–'} · ${S.goals} שערים העונה</div></div></div>`);
  tone(200, .3, 'triangle', .08); setTimeout(() => fx(it.e), 600); narr('כותרת ספורט היום: ' + it.h + '. ' + it.x);
  cont('אוי... 😬', () => showNews(items, then), '');
}
function kitchen() { setMood('home');
  WD.wKitchen(lk(), S.own || {}); W.o.cam = 'table';
  showNews(dueNews(), () => {
    overlay('<div class="cap">ארוחת בוקר – בחר עד 2 מנות 🍽️</div>');
    foodPick(shuffle(S.own && S.own.chef ? FOODS.breakfast.filter(f => f.good || f.coffee) : FOODS.breakfast).slice(0, 6), 2, sel => {
      W.o.setFood(sel.map(f => f.e)); W.o.eatGo = 1; addTime(15);
      let e = {}; sel.forEach(f => { for (const k in f.fx) e[k] = (e[k] || 0) + f.fx[k] }); fx(e);
      if (sel.some(f => f.crash)) S.today.crash = 1;
      const good = sel.filter(f => f.good).length;
      const tip = good === sel.length ? 'הדיאטנית שירן: ״ארוחה של אלופים! 👏״' : good ? 'הדיאטנית שירן: ״חצי טוב. אפשר יותר טוב 😉״' : 'הדיאטנית שירן: ״באמת?! זה לא אוכל של ספורטאי 😤״';
      const next = sel.some(f => f.coffee) ? coffee : commute;
      btns([{ t: sel.some(f => f.coffee) ? 'להכין קפה ☕' : 'לצאת מהבית 🚪', c: 'go', f: next }], tip);
    });
  });
}
function foodPick(list, max, done) {
  const sel = []; let fired = false;
  const draw = () => {
    ui.innerHTML = ''; const g = document.createElement('div'); g.className = 'food';
    list.forEach(f => { const b = mk(`<span class="e">${f.e}</span>${f.n}`, sel.includes(f) ? 'sel' : ''); b.onclick = () => { click(); if (sel.includes(f)) sel.splice(sel.indexOf(f), 1); else { if (sel.length >= max) sel.shift(); sel.push(f) } W.o.setFood && W.o.setFood(sel.map(s => s.e)); draw() }; g.appendChild(b) });
    ui.appendChild(g); const ok = mk(sel.length ? 'לאכול 😋' : 'בחר מה לאכול', 'go'); ok.disabled = !sel.length; ok.onclick = () => { if (fired) return; fired = true; done(sel.slice()) }; ui.appendChild(ok);
  };
  draw();
}
function coffee() {
  W.o.cam = 'coffee'; overlay('<div class="cap">החזק כדי למזוג – שחרר בפס הירוק</div>');
  let f = 0, pour = false, done = false, last = 0; const o = W.o;
  ui.innerHTML = '<div class="msg">החזק את הכפתור ושחרר כשהקפה מגיע לפס הירוק ☕</div>';
  const b = mk('החזק כדי למזוג ☕', 'go big');
  const tick = ts => { if (!pour || done || W.o !== o) return; if (last) f += (ts - last) * .05; last = ts; o.fill = f; if (f >= 100) end(); else requestAnimationFrame(tick) };
  b.onpointerdown = e => { e.preventDefault(); if (done) return; pour = true; last = 0; o.pour = true; requestAnimationFrame(tick) };
  const up = () => { if (pour && !done && f > 2) end(); pour = false; o.pour = false };
  b.onpointerup = up; b.onpointerleave = up; b.onpointercancel = up; b.oncontextmenu = e => e.preventDefault(); ui.appendChild(b);
  function end() {
    done = true; pour = false; o.pour = false; addTime(8); let t;
    if (f >= 100) { fail(); t = 'נשפך הכל! 🤦'; addTime(5); mod('energy', 3) } else if (f >= 74 && f <= 90) { win(); t = 'קפה מושלם! ☕✨'; mod('energy', 14 + (S.own && S.own.coffee ? 6 : 0)) } else if (f > 90) { t = 'כמעט עד הסוף – טעים'; mod('energy', 10) } else { t = 'קצת מעט קפה 😕'; mod('energy', 6) }
    btns([{ t: 'לצאת מהבית 🚪', c: 'go', f: commute }], t);
  }
}
function commute() { setMood('train');
  addTime(10);
  if (S.flags.car) return driveToTraining();
  if (S.today.mv === 'ride') { WD.wBusIn(lk(), 'yossi'); overlay('<div class="cap">🚗 יוסי אוסף אותך באוטו</div>' + talkHTML('👱', 'יוסי')); return mateChat('yossi', W.o.mate, () => { addTime(25); arriveTraining() }) }
  const rain = S.today.mv === 'rain';
  WD.wStreet(lk(), rain);
  overlay(`<div class="cap">${rain ? '🌧️ גשם! האוטובוס מתעכב' : '🚏 תחנת האוטובוס'} – ${fmt(S.time)}</div>`);
  if (rain) addTime(15);
  btns([{ t: 'לחכות לאוטובוס 🚌', c: 'go', f: busGame }, { t: 'לרוץ לאימון ברגל 🏃 (3 ק״מ)', f: runToTraining }, { t: 'להבריז מהאימון 🛋️', c: 'bad', f: skipTraining }], 'האימון מתחיל ב-' + fmt(TRAIN) + '. מה עושים?');
}
function busGame() {
  const o = W.o; o.zone.visible = true; o.busX = 115;
  overlay('<div class="cap">לחץ כשדלת האוטובוס מול האזור הירוק!</div>');
  let x = 115, sp = .028 + Math.random() * .022, state = 'wait', last = 0;
  const loop = ts => { if (state === 'stop' || W.o !== o) return; if (last) x -= (ts - last) * sp; last = ts; o.busX = x; if (x < -20) { if (state === 'wait') { state = 'gone'; missed('האוטובוס נסע בלעדיך! 😱') } return } requestAnimationFrame(loop) };
  requestAnimationFrame(loop);
  ui.innerHTML = ''; const b = mk('לעלות עכשיו! 🏃', 'go big');
  b.onpointerdown = e => { e.preventDefault(); if (state !== 'wait') return; if (x > 38 && x < 62) { state = 'stop'; win(); o.zone.visible = false; o.board = .01; overlay('<div class="cap">עלית לאוטובוס! 🎉</div>'); ui.innerHTML = ''; setTimeout(busRide, 1400) } else { state = 'done'; sp *= 2; missed(x >= 62 ? 'מוקדם מדי – הנהג לא עצר 😬' : 'מאוחר מדי – האוטובוס נסע 😱') } };
  ui.appendChild(b);
  function missed(t) { fail(); addTime(15); btns([{ t: 'לחכות לאוטובוס הבא 🚌', c: 'go', f: busGame }, { t: 'לרוץ ברגל 🏃', f: runToTraining }, { t: 'להבריז 🛋️', c: 'bad', f: skipTraining }], t + '<br>הבא בעוד 15 דקות. השעה ' + fmt(S.time)) }
}
function runToTraining() { setMood('train');
  WD.wRunFP(lk()); const o = W.o; stopRing();
  overlay('<div class="cap">🏃 רץ לאימון – הקש מהר!</div><div class="power" style="bottom:auto;top:44px"><i id="rd"></i></div><div class="timer" id="tm" style="top:66px">0.0</div>');
  ui.innerHTML = '<div class="msg">הקש מהר לרוץ · ⬅️➡️ כדי לעקוף אנשים!</div><div id="rrow" style="display:flex;gap:6px"></div>'; const row = $('#rrow'); const bl = mk('⬅️', ''), b = mk('לרוץ! 👟', 'go big'), br = mk('➡️', ''); [br, b, bl].forEach(x => { x.style.flex = x === b ? '2' : '1'; row.appendChild(x) });
  bl.onpointerdown = e => { e.preventDefault(); o.lane = Math.max(0, o.lane - 1); tone(600, .03) }; br.onpointerdown = e => { e.preventDefault(); o.lane = Math.min(2, o.lane + 1); tone(600, .03) };
  o.onBump = () => { tone(130, .15, 'sawtooth', .1); pop('😵 נתקלת במישהו!', '#ff6b6b') };
  let t0 = 0, over = false;
  b.onpointerdown = e => { e.preventDefault(); if (over) return; if (!t0) t0 = performance.now(); o.speed = Math.min(11, o.speed + 1.15 * (.55 + S.energy / 220 + S.fitness / 400)); tone(260 + o.speed * 30, .02) };
  const base = W.u; W.u = (dt, t) => { base(dt, t); if (over) return; const p = Math.min(1, o.dist / o.total); const e = $('#rd'); if (e) e.style.width = p * 100 + '%'; const tm = $('#tm'); if (tm && t0) tm.textContent = ((performance.now() - t0) / 1000).toFixed(1); if (p >= 1) fin() };
  function fin() { over = true; const sec = (performance.now() - t0) / 1000; o.speed = 0; win(); bigText('הגעת! 🏁', '#7cff7c'); const mins = Math.round(8 + sec * .9); addTime(mins); fx({ energy: -12, fitness: 3 }); btns([{ t: 'להיכנס למגרש האימונים', c: 'go', f: arriveTraining }], `רצת 3 ק״מ ב-${sec.toFixed(0)} שניות של מאמץ (${mins} דקות בפועל). השעה ${fmt(S.time)}.`) }
}
function driveToTraining() { setMood('train');
  WD.wDrive(lk()); const o = W.o; stopRing();
  overlay('<div class="cap">🏎️ נוהג לאימון ברכב החדש – לחץ על הגז, עקוף מכוניות!</div><div class="power" style="bottom:auto;top:44px"><i id="rd"></i></div><div class="timer" id="tm" style="top:66px">0.0</div>');
  ui.innerHTML = '<div style="display:flex;gap:8px"></div>'; const row = ui.firstChild;
  const L = mk('⬅️', ''), G = mk('🦶 גז', 'go big'), Rb = mk('➡️', ''); [Rb, G, L].forEach(b => { b.style.flex = b === G ? '2' : '1'; row.appendChild(b) });
  // the screen looks forward along the road: left button = lane with smaller x
  L.onpointerdown = e => { e.preventDefault(); if (o.lane > 0) { o.lane = 0; tone(500, .04) } };
  Rb.onpointerdown = e => { e.preventDefault(); if (o.lane < 1) { o.lane = 1; tone(500, .04) } };
  G.onpointerdown = e => { e.preventDefault(); o.gas = 1; G.style.filter = 'brightness(1.3)' };
  const off = () => { o.gas = 0; G.style.filter = '' }; G.onpointerup = off; G.onpointerleave = off; G.onpointercancel = off; G.oncontextmenu = e => e.preventDefault();
  o.onHit = () => { tone(120, .3, 'sawtooth', .15); tone(700, .4, 'square', .05); pop('💥 בום! תיזהר בכביש', '#ff6b6b') };
  let over = false; const t0 = performance.now();
  const base = W.u; W.u = (dt, t) => { base(dt, t); if (over) return; const p = Math.min(1, o.dist / o.total); const e = $('#rd'); if (e) e.style.width = p * 100 + '%'; const tm = $('#tm'); if (tm) tm.textContent = ((performance.now() - t0) / 1000).toFixed(1); if (p >= 1) fin() };
  function fin() {
    over = true; o.gas = 0; const sec = (performance.now() - t0) / 1000, hits = o.hits || 0; win(); bigText(hits ? 'הגעת – עם שריטות 😬' : 'הגעת בסטייל! 😎', hits ? '#ffcc33' : '#7cff7c');
    addTime(Math.round(10 + sec * .6)); if (hits) { fx({ money: -800 * hits, coach: -1 }); pop(`🔧 תיקון שריטות: ₪${800 * hits}`, '#ffcc33') } else fx({ morale: 3, fans: 1 });
    btns([{ t: 'לחנות ולהיכנס למגרש 🅿️', c: 'go', f: arriveTraining }], `נסעת ${sec.toFixed(1)} שניות${hits ? ` · ${hits} פגיעות` : ' · בלי שריטה!'}`);
  }
}
function busRide() {
  const mate = rnd(S.today.mates.concat(['dani', 'alon']));
  WD.wBusIn(lk(), mate);
  overlay('<div class="cap">באוטובוס לאימון 🚌</div>' + talkHTML(mateAv(mate), W.o.mate.userData.o.name));
  if (Math.random() < .6) mateChat(mate, W.o.mate, () => { addTime(30); arriveTraining() });
  else { say('בוקר טוב! עייף? גם אני 😴', W.o.mate); cont('בוקר! 👋', () => { addTime(30); arriveTraining() }) }
}
const mateAv = id => ({ dani: '🧤', alon: '🧢', jimmy: '⚡', moshe: '🛡️', yossi: '💨', avi: '🎖️' })[id] || '🙂';
function mateChat(id, ch, done) {
  const pool = MATE_TALK[id]; S.seen = S.seen || {}; const left = pool.filter((_, i) => !S.seen[id + i]); const q = left.length ? left[Math.random() * left.length | 0] : rnd(pool); S.seen[id + pool.indexOf(q)] = 1;
  if (!$('#bt')) ovAdd(talkHTML(mateAv(id), ch.userData.o.name));
  say(q.q, ch);
  choice(q.a, '', a => { say(a.r, ch); fx(a.e); if (a.set) Object.assign(S.flags, a.set); expr(ch, (a.e.team || 0) >= 0 ? 'happy' : 'sad'); cont('המשך ←', done) });
}
function skipTraining() {
  S.flags.skipped = 1; WD.wHome(lk(), false, S.own);
  overlay('<div class="cap">😎 החלטת להבריז...</div>'); ui.innerHTML = '<div class="msg">רגע של שקט... 😌</div>';
  setTimeout(() => {
    W.o.ring = true; ring(900); overlay('<div class="cap">📱 הטלפון מצלצל – זה המאמן!</div>');
    cont('לענות 📞', () => {
      stopRing(); whistle(); overlay(talkHTML('😡', 'המאמן רוני (בטלפון)', true));
      say('איפה אתה?!? כל הקבוצה מחכה! קנס 2,000 ₪! ואם אתה לא פה בעוד חצי שעה – אתה על הספסל בשבת!! 😡'); mod('coach', -18); setTimeout(() => mod('money', -2000), 500);
      btns([{ t: 'סליחה! אני בדרך במונית 🚕', c: 'go', f: () => { addTime(35); mod('money', -120); arriveTraining() } }, { t: 'להגיד שאתה חולה 🤒 (לא באמת)', c: 'bad', f: () => { say('חולה, אה...? 🤨 נדבר.'); mod('coach', -12); mod('team', -6); S.news.push({ day: S.absDay + 1, h: 'נעלם מהאימון: ״חולה״ – אבל צולם בקניון?', x: 'אוהד אחד העלה תמונה שלו עם שייק בקניון. המאמן לא הגיב.', e: { coach: -6, fans: -4 } }); cont('לסיים את היום 🌙', evening, '') } }]);
    }, 'gold');
  }, 1600);
}

/* ================= training hub (free roam) ================= */
function arriveTraining() {
  const late = S.time - TRAIN; S.today.late = Math.max(0, late);
  hub(late > 0 ? 'late' : 'ontime');
}
function hub(entry) { setMood('train');
  WD.wHub(lk(), { mates: S.today.mates, drillLabel: S.today.drill.l });
  const o = W.o; for (const k in S.today.done) if (o.st[k]) o.st[k].done = 1;
  if (entry === 'back') { const s = o.st[S.today.lastSt] || o.st.drill; o.me.position.set(s.x, 0, s.z + 1.8) }
  o.mode = 'roam';
  const base = W.u; W.u = (dt, t) => { base(dt, t); roam(dt, t) };
  if (entry === 'late') {
    o.mode = 'busy'; o.me.position.set(-3.5, 0, 1); o.me.rotation.y = PI * .8; expr(o.coach, 'shout'); play(o.coach, 'headShake'); whistle();
    overlay(talkHTML('😡', 'המאמן רוני', true));
    say(`איחרת ב-${S.today.late} דקות!! אצלי לא מאחרים! 5 סיבובים מסביב למגרש – עכשיו!`, o.coach, 4);
    mod('coach', -(6 + Math.min(18, Math.round(S.today.late / 2)))); S.flags.wasLate = 1; setTimeout(() => mod('money', -500), 600);
    return cont('לרוץ סיבובי עונש 🏃', laps, 'bad');
  }
  if (entry === 'ontime' || entry === 'late-done') {
    o.mode = 'busy'; o.me.position.set(-3, 0, 1); expr(o.coach, entry === 'ontime' ? 'happy' : 'neutral'); play(o.coach, entry === 'ontime' ? 'agree' : 'idle');
    overlay(talkHTML(entry === 'ontime' ? '😀' : '😐', 'המאמן רוני'));
    say(entry === 'ontime' ? `בוקר טוב ${S.look.name}! היום ${S.today.drill.n}. תסתובב, תעשה את התרגיל, ואל תשכח לאכול נכון.` : 'טוב. עכשיו לעבודה. היום ' + S.today.drill.n + '.', o.coach);
    if (entry === 'ontime') mod('coach', 3);
    return cont('יאללה! 🕹️', () => { overlay(''); play(o.coach, 'idle'); expr(o.coach, 'smile'); roamUI() });
  }
  roamUI();
}
function laps() {
  const o = W.o; o.mode = 'laps'; overlay('<div class="cap" id="lc">סיבוב 0 מתוך 5</div><div class="timer" id="tm">10</div>');
  let n = 0, need = 30, tl = 11, over = false, ang = 0, tgt = 0;
  ui.innerHTML = '<div class="prog"><div id="pg"></div></div>'; const b = mk('לרוץ! (הקש מהר) 👟', 'bad big'); ui.appendChild(b);
  // smooth lap running: taps build speed that fades slowly; the runner faces the way he actually moves; chase camera
  let spd = 0; const cam = new THREE.Vector3(0, 6, 16);
  const base = W.u; W.u = (dt, t) => { base(dt, t); if (o.mode !== 'laps') return;
    const want = Math.max(0, Math.min(1, (tgt - ang) / 1.2)) * 7.5; spd += (want - spd) * Math.min(1, dt * 2.2);
    const r = Math.hypot(12 * Math.cos(ang), 8 * Math.sin(ang)); const pa = ang; ang = Math.min(tgt, ang + spd / r * dt);
    const px = Math.sin(ang) * 12, pz = -4 + Math.cos(ang) * 8, dx = px - o.me.position.x, dz = pz - o.me.position.z; o.me.position.set(px, 0, pz);
    if (Math.hypot(dx, dz) > 1e-4) turnTo(o.me, Math.atan2(dx, dz), dt, 8);
    if (spd > .6) runA(o.me, .65 + spd / 9); else if (spd < .3) idle(o.me);
    const hd = o.me.rotation.y; cam.lerp(new THREE.Vector3(px - Math.sin(hd) * 6.5 + Math.cos(hd) * 2.5, 4.2, pz - Math.cos(hd) * 6.5 - Math.sin(hd) * 2.5), Math.min(1, dt * 2.5)); W.c.position.copy(cam); W.c.lookAt(px, 1, pz) };
  b.onpointerdown = e => { e.preventDefault(); if (over) return; n++; tone(250 + n * 8, .03); $('#pg').style.width = n / need * 100 + '%'; $('#lc').textContent = 'סיבוב ' + Math.min(5, Math.floor(n / 6)) + ' מתוך 5'; tgt = n / need * 5 * PI * 2; if (n >= need) fin(true) };
  const iv = setInterval(() => { if (W.o !== o) return clearInterval(iv); tl--; const e = $('#tm'); if (e) e.textContent = tl; if (tl <= 0) fin(false) }, 1000);
  function fin(ok) { if (over) return; over = true; clearInterval(iv); mod('energy', -12); addTime(20); if (!ok) mod('coach', -4); btns([{ t: 'להמשיך', c: 'go', f: () => { o.mode = 'roam'; hub('late-done') } }], ok ? 'סיימת 😮‍💨 המאמן מהנהן.' : 'לא סיימת בזמן... המאמן: ״נדבר על זה!״') }
}
function roam(dt, t) {
  const o = W.o; if (o.faceT !== undefined && o.mode === 'busy') turnTo(o.me, o.faceT, dt, 5); if (o.mateT && o.mode === 'busy') turnTo(o.mateT[0], o.mateT[1], dt, 5); if (o.mode !== 'roam') { o.busyTalk = o.mode === 'busy' || o.mode === 'race'; return } o.busyTalk = false; o.faceT = undefined; o.mateT = null;
  const v = readMove(), me = o.me; const sp = 5.6 * (.6 + S.energy / 250);
  o.now = t; if (!o.pop) { o.popT = (o.popT ?? 6) - dt; if (o.popT <= 0) hubPop() }
  if ((o.lock || 0) > t) { } else if (v.m > .1) { me.position.x += v.x * sp * dt * v.m; me.position.z += v.y * sp * dt * v.m; turnTo(me, Math.atan2(v.x, v.y), dt, 10); v.m > .6 ? runA(me, .8 + v.m * .4) : walkA(me, 1.2) } else idle(me);
  me.position.x = Math.max(-18, Math.min(18, me.position.x)); me.position.z = Math.max(-19, Math.min(12.4, me.position.z));
  [o.coach, o.chef, ...o.mates].forEach(n => { const dx = me.position.x - n.position.x, dz = me.position.z - n.position.z, d = Math.hypot(dx, dz); if (d < .8 && d > 0) { me.position.x = n.position.x + dx / d * .8; me.position.z = n.position.z + dz / d * .8 } });
  let best = null, bd = 1.7; for (const k in o.st) { const s = o.st[k]; const d = Math.hypot(me.position.x - s.x, me.position.z - s.z); if (d < bd) { bd = d; best = k } }
  if (best !== o.near) { o.near = best; const ab = $('#act'); if (ab) { ab.disabled = !best || (o.st[best].done && best !== 'exit'); ab.innerHTML = best ? (o.st[best].done && best !== 'exit' ? '✔ ' : '') + o.st[best].txt : 'התקרב לטבעת זוהרת' } }
  if (!S.today.hubEv && t > 4) { S.today.hubEv = 1; if (Math.random() < .4) { const ev = pickEvent('hub'); if (ev) { o.mode = 'busy'; runEvent(ev, () => { o.mode = 'roam'; roamUI() }) } } }
}
/* quick pop-up situations while roaming the training ground – decide fast, or the moment is gone */
const POPS = [
  { k: 'push', q: '😤 {m} נתקל בך בכוונה ודוחף אותך!', a: [{ t: 'לדחוף בחזרה', e: { team: -4, coach: -3, morale: 2 }, r: 'המאמן שרק: ״מספיק! שניכם!״ 😠' }, { t: 'לקום ולהמשיך', e: { team: 3, coach: 3 }, r: 'בגרות. המאמן ראה הכל 👍' }], miss: { e: { morale: -2 }, r: 'נשארת על הדשא... כולם צוחקים' } },
  { k: 'ball', q: '⚽ כדור חופשי מתגלגל אליך – השער פנוי!', a: [{ t: 'לבעוט לשער!', e: null, r: '' }, { t: 'להחזיר למאמן', e: { coach: 2 }, r: '״תודה״, אומר המאמן' }], miss: { e: {}, r: 'הכדור התגלגל ליוסי. הוא הבקיע 😅' } },
  { k: 'sprint', q: '🏃 המאמן: ״מי מנצח את {m} בספרינט?!״', a: [{ t: 'אני! קדימה', e: { fitness: 3, energy: -6, coach: 3 }, r: 'ניצחת בחצי צעד! 💨' }, { t: 'אני עייף', e: { coach: -2 }, r: 'המאמן רושם משהו בפנקס...' }], miss: { e: { coach: -2 }, r: 'לא הגבת – {m} רץ לבד' } },
  { k: 'drink', q: '🥤 {m} מציע לך משקה אנרגיה חדש', a: [{ t: 'לשתות', e: null, r: '' }, { t: 'רק מים, תודה', e: { form: 1 }, r: 'הדיאטנית מחייכת מרחוק 💧' }], miss: { e: {}, r: '{m} שתה לבד' } },
  { k: 'scout', q: '🔭 סקאוט של קבוצה גדולה ביציע!', a: [{ t: 'לעשות טריק מרשים', e: null, r: '' }, { t: 'לשחק פשוט ובטוח', e: { coach: 2, form: 1 }, r: 'המאמן מעריך משמעת 👌' }], miss: { e: {}, r: 'הסקאוט הלך' } },
  { k: 'mock', q: '😜 {m} צוחק על התספורת שלך מול כולם', a: [{ t: 'לצחוק איתו', e: { team: 4, morale: 1 }, r: 'כל הקבוצה צוחקת יחד 😂' }, { t: 'להתעצבן', e: { team: -3, morale: -2 }, r: 'אווירה מתוחה...' }], miss: { e: { morale: -1 }, r: 'שתקת. זה עקץ.' } },
  { k: 'invader', q: '🏃 אוהד פרץ למגרש עם חולצה – רוצה חתימה!', a: [{ t: 'לחתום לו ✍️', e: null, r: '' }, { t: 'לקרוא לאבטחה 🚨', e: { fans: -3, coach: 1 }, r: 'המאבטחים ליוו אותו החוצה... הוא נראה שבור 😢' }], miss: { e: { fans: -2 }, r: 'המאבטחים הוציאו אותו' } },
  { k: 'press', q: '🎤 עיתונאי ליד הגדר: ״משפט אחד לקראת השבת?״', a: [{ t: '״ננצח!״', e: { fans: 3, coach: -1 }, r: 'הציטוט כבר ברשת 🔥' }, { t: 'להמשיך להתאמן', e: { coach: 1 }, r: 'מקצוען.' }], miss: { e: {}, r: 'העיתונאי ויתר' } },
];
const A0 = (p, c) => onceAt(p, c, 0, 'idle');
function hubPop(force) {
  const o = W.o; if (!o || o.mode !== 'roam') return; const p = force ? POPS.find(x => x.k === force) : rnd(POPS); const mi = Math.random() * o.mates.length | 0, mate = o.mates[mi], mn = (mate.userData.o && mate.userData.o.name) || 'חבר לקבוצה';
  o.pop = 1; o.popT = 7 + Math.random() * 5; const T = s => s.replace(/\{m\}/g, mn);
  if (p.k === 'push' || p.k === 'mock') { mate.position.set(o.me.position.x + 1.1, 0, o.me.position.z + .6); mate.rotation.y = Math.atan2(o.me.position.x - mate.position.x, o.me.position.z - mate.position.z); onceAt(mate, p.k === 'push' ? 'angry' : 'cocky', 0, 'idle') }
  let inv = null, pBall = null;
  if (p.k === 'ball') { const me = o.me; pBall = ball(W.s, me.position.x - 6, .11, me.position.z - 5); const from = pBall.position.clone(), t0 = performance.now(); o.lock = (o.now || 0) + 1.6; const roll = () => { if (!pBall.parent || pBall.userData.kicked) return; const k = Math.min(1, (performance.now() - t0) / 1500), e = 1 - Math.pow(1 - k, 2); const fwd = new THREE.Vector3(Math.sin(me.rotation.y), 0, Math.cos(me.rotation.y)); pBall.position.lerpVectors(from, new THREE.Vector3(me.position.x + fwd.x * .45, .11, me.position.z + fwd.z * .45), e); pBall.rotation.x -= .25 * (1 - k); if (k < 1) requestAnimationFrame(roll) }; roll(); turnTo(me, Math.atan2(from.x - me.position.x, from.z - me.position.z), 1, 1) }
  if (p.k === 'invader') { inv = casual(2); const me = o.me; inv.position.set(me.position.x + 3, 0, 12); W.s.add(inv); runA(inv, 1.2); const t0 = performance.now(); const go2 = () => { if (W.o !== o || !inv.parent) return; const d = new THREE.Vector3(me.position.x + .9 - inv.position.x, me.position.y, me.position.z + .6 - inv.position.z); if (d.length() > .15 && inv.userData.chase !== false) { inv.position.addScaledVector(d.normalize(), Math.min(d.length(), .09)); inv.rotation.y = Math.atan2(d.x, d.z); requestAnimationFrame(go2) } else { idle(inv); inv.rotation.y = Math.atan2(me.position.x - inv.position.x, me.position.z - inv.position.z); onceAt(inv, 'happyG', 0, 'idle') } }; go2(); o.lock = (o.now || 0) + 5 }
  const invOut = (happy) => { if (!inv) return; const f = inv; f.userData.chase = false; onceAt(f, happy ? 'jump' : 'sigh', 0, 'run'); setTimeout(() => { runA(f, 1.2); f.rotation.y = 0; const away = () => { if (!f.parent) return; f.position.z += .12; if (f.position.z < 14) requestAnimationFrame(away); else { W.s.remove(f); W.chars = W.chars.filter(c => c !== f) } }; away() }, 1200) };
  if (p.k === 'push') { o.lock = (o.now || 0) + 2.2; onceAt(o.me, 'trip', 0, 'idle'); tone(140, .2, 'sawtooth', .12) }
  narr(T(p.q));
  ovAdd(`<div class="popq" id="popq"><div class="pq">${T(p.q)}</div><div class="pb"></div><div class="pt"><i id="ptb"></i></div></div>`);
  const box = $('#popq'), pb = box.querySelector('.pb'); let over = false; const t0 = performance.now(), LIM = 5500;
  const end = (res) => { if (over) return; over = true; box.remove(); o.pop = 0; if (res === p.miss) invOut(false); if (pBall && !pBall.userData.kicked) { pBall.userData.kicked = 1; const b0 = pBall.position.clone(), t0 = performance.now(); const away = () => { const k = Math.min(1, (performance.now() - t0) / 1200); pBall.position.set(b0.x + k * 5, .11, b0.z + k * 4); if (k < 1) requestAnimationFrame(away); else W.s.remove(pBall) }; away() } if (res.e) fx(res.e); if (res.r) pop(T(res.r), '#fff') };
  p.a.forEach((a, i) => { const b = mk(a.t, i ? '' : 'go'); b.onclick = () => { click(); let res = a;
    if (p.k === 'ball' && !i) { const me = o.me, fwd = new THREE.Vector3(Math.sin(me.rotation.y), 0, Math.cos(me.rotation.y)); const bl = pBall || ball(W.s, me.position.x + fwd.x * .45, .11, me.position.z + fwd.z * .45); bl.userData.kicked = 1; bl.position.set(me.position.x + fwd.x * .45, .11, me.position.z + fwd.z * .45); const g0 = Math.random() < .45 + S.form / 250; const from = bl.position.clone(), to = new THREE.Vector3(g0 ? (Math.random() - .5) * 3.6 : (Math.random() < .5 ? -4 : 4), g0 ? .6 + Math.random() * 1.2 : 2.6, -16.2); me.rotation.y = Math.atan2(to.x - me.position.x, to.z - me.position.z); setTimeout(() => { const t0 = performance.now(); const fly = () => { const k = Math.min(1, (performance.now() - t0) / 900); bl.position.lerpVectors(from, to, k); bl.position.y += Math.sin(k * PI) * 1.2; bl.rotation.x -= .3; if (k < 1 && W.o === o) requestAnimationFrame(fly); else setTimeout(() => W.s.remove(bl), 1500) }; fly() }, 180);
      onceAt(o.me, 'kick', .25, 'idle'); o.lock = (o.now || 0) + .8; const g = g0; res = g ? { e: { form: 3, coach: 2, morale: 2 }, r: 'גוווול! כולם מוחאים כפיים 👏' } : { e: { morale: -1 }, r: 'עף מעל... 🙈' }; g ? (win(), roar(.6, .1)) : fail() }
    if (p.k === 'drink' && !i) { const r2 = Math.random() < .7 ? { e: { energy: 9 }, r: 'וואו, טורבו! ⚡' } : { e: { energy: 4, form: -3 }, r: 'כאבי בטן באמצע התרגיל 🤢' }; end({}); o.mode = 'busy'; input.x = input.y = 0; idle(o.me); mate.position.set(o.me.position.x + .9, 0, o.me.position.z + .3); mate.rotation.y = Math.atan2(o.me.position.x - mate.position.x, o.me.position.z - mate.position.z); A0(mate, 'ack'); return eatScene(o.me, '🥤', 3, 'לגימה – הקש לכל שלוק', () => { fx(r2.e); pop(r2.r, '#fff'); roamUI() }) }
    if (p.k === 'scout' && !i) { onceAt(o.me, rnd(['cartwheel', 'kipup']), 0, 'idle'); o.lock = (o.now || 0) + 2.5; res = Math.random() < .7 ? { e: { fans: 4, morale: 3 }, r: 'הסקאוט רשם את השם שלך! ✍️' } : { e: { energy: -6, coach: -3 }, r: 'החלקת... המאמן לא מרוצה 😬' } }
    if (p.k === 'push' && !i) { onceAt(mate, 'trip', 0, 'idle') }
    if (p.k === 'sprint' && !i) { end({}); return sprintRace(mate, mn) }
    if (p.k === 'mock' && i) { o.me.rotation.y = Math.atan2(mate.position.x - o.me.position.x, mate.position.z - o.me.position.z); onceAt(o.me, 'angry', 0, 'idle'); o.lock = (o.now || 0) + 2.4; const d = new THREE.Vector3().subVectors(mate.position, o.me.position).setY(0).normalize(); setTimeout(() => { onceAt(mate, 'trip', 0, 'idle'); tone(140, .15, 'sawtooth', .1); const m0 = mate.position.clone(), t0 = performance.now(); const sl = () => { const k = Math.min(1, (performance.now() - t0) / 500); mate.position.copy(m0).addScaledVector(d, k * 1.1); if (k < 1) requestAnimationFrame(sl) }; sl() }, 700) }
    if (p.k === 'invader') { if (!i) { end({}); o.mode = 'busy'; input.x = input.y = 0; idle(o.me); o.me.rotation.y = Math.atan2(inv.position.x - o.me.position.x, inv.position.z - o.me.position.z); return autograph(ok => { fx({ fans: ok ? 5 : 2, coach: -1 }); pop(ok ? 'האוהד בוכה מאושר 😭❤️' : 'חתימה מהירה... הוא בכל זאת מאושר', '#fff'); invOut(true); roamUI() }, 'shirt') } invOut(false) }
    if (p.k === 'press' && !i) { const j = casual(3); j.position.set(o.me.position.x + 1, 0, o.me.position.z + 1); j.rotation.y = Math.atan2(o.me.position.x - j.position.x, o.me.position.z - j.position.z); W.s.add(j); const mic = WD.emojiSprite('🎤', .25); mic.position.set(j.position.x - .15, 1.35, j.position.z - .2); W.s.add(mic); o.me.rotation.y = Math.atan2(j.position.x - o.me.position.x, j.position.z - o.me.position.z); talk(o.me, 2.5); onceAt(j, 'nod', 0, 'idle'); o.lock = (o.now || 0) + 2.6; setTimeout(() => { W.s.remove(j); W.s.remove(mic); W.chars = W.chars.filter(c => c !== j) }, 3200) }
    end(res) }; pb.appendChild(b) });
  const tick = () => { if (over) return; if (W.o !== o || o.mode !== 'roam') { over = true; box && box.remove(); o.pop = 0; return } const k = 1 - (performance.now() - t0) / LIM; const e = $('#ptb'); if (e) e.style.width = Math.max(0, k * 100) + '%'; if (k <= 0) end(p.miss); else requestAnimationFrame(tick) }; tick();
}
/* a real 40 m sprint against a teammate: tap fast, he runs at his own pace */
function sprintRace(mate, mn, cb) { setMood('match');
  const o = W.o; o.mode = 'race'; input.x = input.y = 0;
  const home = mate.position.clone(), Z = 7, X0 = -13, X1 = 13; let mx = X0, ex = X0, ms = 0, es = 0, st = 'count', t0 = 0, won = null;
  o.me.position.set(X0, 0, Z - .9); mate.position.set(X0, 0, Z + .9); o.me.rotation.y = mate.rotation.y = PI / 2; idle(o.me); idle(mate); o.busyTalk = true;
  const lines = [X0, X1].map((x, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.25, 4), new THREE.MeshBasicMaterial({ color: i ? 0xffd400 : 0xffffff })); m.rotation.x = -PI / 2; m.position.set(x, .03, Z); W.s.add(m); return m });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.4, .5), new THREE.MeshBasicMaterial({ color: 0xffd400, side: THREE.DoubleSide })); flag.position.set(X1, 2.2, Z); flag.rotation.y = PI / 2; W.s.add(flag); [-2, 2].forEach(dz => { const p2 = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, 2.4, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); p2.position.set(X1, 1.2, Z + dz); W.s.add(p2); lines.push(p2) }); lines.push(flag);
  const mateTop = 7.3 + Math.random() * 1.2 - (S.fitness - 60) / 40;
  overlay(`<div class="cap">🏁 ספרינט מול ${mn} – הקש מהר כשיוצאים!</div><div class="power" style="bottom:auto;top:44px"><i id="rd"></i></div>`);
  ui.innerHTML = ''; const b = mk('🏃 לרוץ! (הקש מהר)', 'go big'); b.disabled = true; ui.appendChild(b);
  b.onpointerdown = e => { e.preventDefault(); if (st !== 'go') return; ms = Math.min(10.5, ms + 1.05 * (.6 + S.energy / 250 + S.fitness / 400)); tone(300 + ms * 30, .02) };
  ['3', '2', '1'].forEach((n, i) => setTimeout(() => { if (W.o === o) { bigText(n, '#fff', 600); tone(500, .12) } }, 400 + i * 800));
  setTimeout(() => { if (W.o !== o) return; st = 'go'; whistle(); bigText('צא!', '#7cff7c', 600); b.disabled = false; t0 = performance.now() }, 2800);
  const base = W.u; W.u = (dt, t) => { base(dt, t); if (o.mode !== 'race') return;
    if (st === 'go' || st === 'end') { es += ((st === 'go' ? mateTop : 0) - es) * Math.min(1, dt * (st === 'go' ? 1.4 : 2)); if (st === 'go') ms *= Math.pow(.62, dt); else ms *= Math.pow(.2, dt); }
    mx += ms * dt; ex += es * dt;
    o.me.position.x = mx; mate.position.x = ex; ms > .5 ? runA(o.me, .7 + ms / 10) : idle(o.me); es > .5 ? runA(mate, .7 + es / 10) : idle(mate);
    const e = $('#rd'); if (e) e.style.width = Math.min(100, (mx - X0) / (X1 - X0) * 100) + '%';
    if (st === 'go' && (mx >= X1 || ex >= X1)) { st = 'end'; won = mx >= ex; const sec = ((performance.now() - t0) / 1000).toFixed(2);
      if (won) { win(); roar(.6, .1); bigText(`ניצחת! 💨 ${sec} שנ׳`, '#7cff7c', 1800); fx({ fitness: 3, coach: 4, morale: 3, energy: -6 }); setTimeout(() => onceAt(o.me, 'happyG', 0, 'idle'), 900); setTimeout(() => onceAt(mate, 'sigh', 0, 'idle'), 900) }
      else { fail(); bigText(`${mn} ניצח בחצי צעד 😮‍💨`, '#ffcc33', 1800); fx({ fitness: 2, energy: -6, morale: -1 }); setTimeout(() => onceAt(mate, 'cocky', 0, 'idle'), 900) }
      setTimeout(() => btns([{ t: 'לחזור לאימון', c: 'go', f: () => { mate.position.copy(home); lines.forEach(l => W.s.remove(l)); o.busyTalk = false; addTime(10); (cb || roamUI)() } }], won ? 'המאמן: ״זה מה שאני רוצה לראות!״' : 'המאמן: ״כמעט! עוד כוח בסוף.״'), 1500) }
    const cx = (mx + ex) / 2, gap = Math.abs(mx - ex); W.c.position.set(cx - 2, 6.8 + gap * .25, Z - 6 - gap * .3); W.c.lookAt(cx + 1.5, .5, Z + .5);
  };
}
function roamUI() {
  const o = W.o; o.mode = 'roam'; o.near = undefined;
  overlay(`<div class="cap">🕹️ מגרש האימונים · עד 13:00 · ${fmt(S.time)}</div>`);
  ui.innerHTML = ''; const c = document.createElement('div'); c.className = 'ctrl'; ui.appendChild(c); joystick(c);
  const a = document.createElement('div'); a.className = 'acts'; c.appendChild(a);
  const ab = mk('התקרב לטבעת זוהרת', 'gold'); ab.id = 'act'; ab.disabled = true; ab.onclick = () => { click(); if (o.near) station(o.near) }; a.appendChild(ab);
  const todo = ['drill', 'coach', 'food', 'gym', 'fans', 'mate0', 'mate1'].filter(k => !S.today.done[k]).length;
  a.insertAdjacentHTML('beforeend', `<div class="small">${S.today.done.drill ? '✔ התרגיל בוצע' : '⚠️ חובה: ' + S.today.drill.l}<br>עוד ${todo} דברים לעשות</div>`);
}
function station(k) {
  const o = W.o; if (o.st[k].done && k !== 'exit') return;
  o.mode = 'busy'; input.x = input.y = 0; idle(o.me); S.today.lastSt = k;
  const back = (cost) => { if (k !== 'exit') { S.today.done[k] = 1; o.st[k].done = 1 } if (cost) addTime(cost); if (S.time >= HUB_END) { return btns([{ t: 'האימון נגמר – הביתה 🏠', c: 'go', f: endTraining }], 'השעה ' + fmt(S.time) + '. יום האימון הסתיים.') } overlay(''); roamUI() };
  const faceTo = n => { o.faceT = Math.atan2(n.position.x - o.me.position.x, n.position.z - o.me.position.z) };
  if (k === 'drill') return btns([{ t: '▶ להתחיל: ' + S.today.drill.n, c: 'go', f: () => runDrill(S.today.drill.id, () => { S.today.done.drill = 1; addTime(60); hub('back') }) }, { t: 'אחר כך', f: () => back(0) }]);
  if (k === 'coach') { faceTo(o.coach); return coachOffice(() => { S.today.done.coach = 1; addTime(15); hub('back') }) }
  if (k === 'food') {
    overlay(talkHTML('👩‍🍳', 'שירן – הדיאטנית')); say('צריך משהו בין האימונים? תבחר בחוכמה 😉', o.chef);
    return foodPick(shuffle(FOODS.hub).slice(0, 3), 1, sel => { const f = sel[0]; fx(f.fx); say(f.good ? 'בחירה מצוינת! 💚' : 'נו באמת... 🙄', o.chef); expr(o.chef, f.good ? 'happy' : 'angry'); eatScene(o.me, f.e, 3, 'תאכל – הקש לכל ביס', () => cont('תודה!', () => back(10))) });
  }
  if (k === 'gym') { const g = (kind, e, cost, extra) => () => gymSession(kind, () => { fx(e); if (extra) extra(); S.today.done.gym = 1; addTime(cost); hub('back') }); return btns([{ t: '🏋️ סקוואטים (+כושר, -אנרגיה)', f: g('strength', { fitness: 6, form: 2, energy: -14 }, 45) }, { t: '🏃 הליכון – אירובי', f: g('treadmill', { fitness: 4, energy: -8 }, 30) }, { t: '💆 עיסוי וטיפול (+אנרגיה)', f: g('massage', { energy: 16 }, 30, () => { S.flags.hiddenInjury = 0 }) }, { t: '🧊 אמבטיית קרח', f: g('ice', { energy: 9, fitness: 1 }, 20, () => { S.flags.safeLeg = 1 }) }, { t: 'אחר כך', f: () => { o.mode = 'roam'; roamUI() } }], 'חדר הכושר והטיפולים') }
  if (k === 'fans') return fanSigning(2, true, () => back(20));
  if (k === 'mate0' || k === 'mate1') { const i = +k[4], id = S.today.mates[i], m = o.mates[i]; faceTo(m); o.mateT = [m, Math.atan2(o.me.position.x - m.position.x, o.me.position.z - m.position.z)]; overlay(talkHTML(mateAv(id), m.userData.o.name)); return mateChat(id, m, () => back(10)) }
  if (k === 'exit') {
    if (!S.today.done.drill) return btns([{ t: 'לצאת בכל זאת 🚪', c: 'bad', f: () => { S.flags.skipped = 1; o.mode = 'busy'; expr(o.coach, 'shout'); play(o.coach, 'headShake'); whistle(); overlay(talkHTML('😡', 'המאמן רוני', true)); say('אתה הולך בלי להתאמן?!? קנס 2,000 ₪ ושאתה לא תחלום לפתוח בשבת!', o.coach); mod('coach', -18); mod('team', -4); setTimeout(() => mod('money', -2000), 500); cont('הביתה...', endTraining, '') } }, { t: 'רגע, אני חוזר להתאמן', c: 'go', f: () => back(0) }], '⚠️ לא עשית את התרגיל! המאמן יכעס מאוד.');
    return endTraining();
  }
}
function gymSession(kind, done) { setMood('train');
  WD.wGym(lk(), kind); const o = W.o;
  if (kind === 'massage' || kind === 'ice') {
    overlay(`<div class="cap">${kind === 'massage' ? '💆 עיסוי שחרור שרירים' : '🧊 אמבטיית קרח – 3 דקות!'}</div>`); let n = 0;
    btns([{ t: kind === 'ice' ? '🥶 להחזיק מעמד (הקש)' : '😌 לנשום עמוק (הקש)', c: 'go big', f: () => { } }]); const b = ui.querySelector('.btn'); b.onclick = null;
    b.onpointerdown = e => { e.preventDefault(); n++; tone(kind === 'ice' ? 900 : 300, .05, 'sine', .05); b.innerHTML = (kind === 'ice' ? '🥶 ' : '😌 ') + n + ' / 8'; if (n >= 8) { b.onpointerdown = null; win(); btns([{ t: 'לחזור למגרש', c: 'go', f: done }], kind === 'ice' ? 'השרירים שלך מודים לך 🧊' : 'הגוף רגוע ומשוחרר ✨') } };
    return;
  }
  if (kind === 'treadmill') {
    overlay('<div class="cap">🏃 הליכון – הקש מהר 8 שניות</div><div class="timer" id="tm">8</div>'); let n = 0, tl = 8, over = false;
    const b = mk('לרוץ! 👟', 'go big'); ui.innerHTML = '<div class="prog"><div id="pg"></div></div>'; ui.appendChild(b);
    b.onpointerdown = e => { e.preventDefault(); if (over) return; n++; tone(300 + n * 5, .02); $('#pg').style.width = Math.min(100, n / 40 * 100) + '%'; o.me.userData.acts.jog && (o.me.userData.acts.jog.timeScale = 1 + Math.min(1, n / 40)) };
    const iv = setInterval(() => { if (W.o !== o) return clearInterval(iv); tl--; const e = $('#tm'); if (e) e.textContent = tl; if (tl <= 0) { over = true; clearInterval(iv); win(); btns([{ t: 'לחזור למגרש', c: 'go', f: done }], `${n} צעדים! ${n >= 40 ? 'כושר של אלוף 💪' : 'אפשר יותר 😅'}`) } }, 1000);
    return;
  }
  overlay('<div class="cap">🏋️ 8 סקוואטים – הקש כשהפס בירוק</div><div class="power" style="bottom:auto;top:44px"><i id="rb" style="width:100%;background:linear-gradient(90deg,#e0533f 0 35%,#2fc56e 35% 65%,#e0533f 65%)"></i></div><div id="rk" style="position:absolute;top:40px;width:4px;height:24px;background:#fff;left:20%"></div>');
  let reps = 0, good = 0, x = 0, dir = 1, busy = false, last = 0;
  const loop = ts => { if (W.o !== o || reps >= 8) return; if (last) x += dir * (ts - last) * .0012; last = ts; if (x > 1) { x = 1; dir = -1 } if (x < 0) { x = 0; dir = 1 } const k = $('#rk'); if (k) k.style.left = (20 + x * 60) + '%'; requestAnimationFrame(loop) }; requestAnimationFrame(loop);
  btns([{ t: '⬇️⬆️ סקוואט!', c: 'go big', f: () => { } }]); const b = ui.querySelector('.btn'); b.onclick = null;
  b.onpointerdown = e => { e.preventDefault(); if (busy || reps >= 8) return; busy = true; const ok = x > .35 && x < .65; reps++; if (ok) { good++; tone(700, .08, 'triangle', .08) } else tone(180, .1, 'sawtooth', .05); pop(ok ? 'חזרה מושלמת!' : 'טכניקה גרועה', ok ? '#7f7' : '#ffcc33');
    let t = 0; const st = performance.now(); onceAt(o.me, 'squat', 0, 'idle', CLIPS.squat ? CLIPS.squat.duration / .9 : 1); const an = () => { t = (performance.now() - st) / 700; o.ph = -PI / 2 + Math.min(1, t) * PI * 2; if (t < 1 && W.o === o) requestAnimationFrame(an); else { o.ph = -PI / 2; busy = false; if (reps >= 8) { win(); btns([{ t: 'לחזור למגרש', c: 'go', f: done }], `${good} מתוך 8 חזרות מושלמות ${good >= 6 ? '💪' : ''}`) } } }; an() };
  o.ph = -PI / 2;
}
function endTraining() { if (S.today.crash) { mod('energy', -10); pop('המשקה אנרגיה נגמר... 😵', '#ffcc33') } S.time = Math.max(S.time, 13 * 60 + 30); overlay('<div class="cap">🏁 סוף האימון – מה עושים אחר הצהריים?</div>'); btns([{ t: '🗼 לטייל בפריז', c: 'go big', f: paris }, { t: '🏠 ישר הביתה', f: evening }], 'יש לך אחר צהריים חופשי') }
function coachOffice(done) { setMood('tense');
  WD.wOffice(lk()); const c = W.o.coach; overlay(talkHTML('🧑‍🏫', 'המאמן רוני – שיחה אישית'));
  say('כן ' + S.look.name + ', על מה רצית לדבר?', c);
  const opts = COACH_TALK.filter(x => !x.cond || x.cond(S));
  choice(opts.map(x => ({ ...x, c: '' })), '', x => {
    if (x.tip) { const w = ['fitness', 'form', 'energy', 'team'].sort((a, b) => S[a] - S[b])[0]; const tips = { fitness: 'הכושר הגופני שלך. תאכל נכון ותלך לחדר הכושר.', form: 'הביצועים באימונים. תן הכל בתרגילים.', energy: 'אתה נראה עייף. תישן יותר, פחות מסיבות.', team: 'הקשר עם החברים לקבוצה. תדבר איתם, תהיה חלק.' }; say('מה שהכי צריך שיפור: ' + tips[w], c); fx({ coach: 2 }); return cont('תודה המאמן', done) }
    const ok = x.ok ? x.ok(S) : true; expr(c, ok ? 'happy' : 'neutral'); play(c, ok ? 'agree' : 'headShake');
    say(ok ? x.yes : x.no, c); fx(ok ? x.ey : x.en); if (ok && x.set) Object.assign(S.flags, x.set); if (ok && x.clear) x.clear.forEach(f => delete S.flags[f]);
    cont('תודה המאמן', done);
  });
}

/* ================= drills ================= */
function runDrill(id, done) { setMood('train');
  const finish = (score, max, txt) => {
    const r = score / max; const e = r >= .75 ? { form: 6, coach: 6, morale: 3 } : r >= .45 ? { form: 3, coach: 2 } : { form: 1, coach: -4 };
    e.energy = -10; fx(e); S.drillsDone = (S.drillsDone || 0) + 1;
    if (r >= .6 && W.o && W.o.me) { const m = W.o.me; W.o.celebrating = 1; m.userData.sit = false; play(m, rnd(CELEB), .3); roar && roar(1, .15) }
    btns([{ t: 'לחזור לאימון', c: 'go', f: done }], txt + (r >= .75 ? ' המאמן: ״מצוין!!״ 👏' : r >= .45 ? ' המאמן: ״לא רע.״' : ' המאמן: ״חלש. להתרכז!״ 😠'));
  };
  if (id === 'sprint') return sprintDrill(finish);
  if (id === 'slalom') return slalomDrill(finish);
  if (id === 'shoot') return kickSeries({ n: 5, kind: 'pen' }, g => finish(g, 5, `הבקעת ${g} מתוך 5.`));
  if (id === 'cross') return kickSeries({ n: 5, kind: 'corners' }, g => finish(g, 4, `פגעת ב-${g} פינות מתוך 5.`));
}
function sprintDrill(finish) {
  const riv = rnd(['jimmy', 'yossi', 'moshe']); WD.wSprint(lk(), riv); const o = W.o; overlay('<div class="cap" id="cd">3</div>');
  let p1 = 0, p2 = 0, go = false, over = false, last = 0;
  ui.innerHTML = ''; const b = mk('לרוץ! (הקש מהר) 👟', 'go big'); ui.appendChild(b);
  b.onpointerdown = e => { e.preventDefault(); if (!go || over) return; o.spd = Math.min(9.5, (o.spd || 0) + 1.05 * (.55 + S.energy / 160 + S.fitness / 400)); tone(400 + o.spd * 20, .02) };
  let c = 3; tone(440, .15);
  const iv = setInterval(() => { c--; if (W.o !== o) return clearInterval(iv); if (c > 0) { $('#cd').textContent = c; tone(440, .15) } else { clearInterval(iv); $('#cd').textContent = 'רוץ! 🏁'; whistle(); go = true; requestAnimationFrame(loop) } }, 800);
  function loop(ts) { if (over || W.o !== o) return; if (last) p2 += (ts - last) * 100 / 7200; last = ts; o.p2 = Math.min(p2, 100); if (o.p1 >= 100) end(true); else if (p2 >= 100) end(false); else requestAnimationFrame(loop) }
  function end(w) { if (over) return; over = true; expr(o.me, w ? 'happy' : 'sad'); if (w) { win(); roar(1, .15) } else fail(); finish(w ? 4 : 1, 4, w ? 'ניצחת בספרינט! 🥇' : 'הפסדת בספרינט 😅') }
}
function slalomDrill(finish) {
  WD.wSlalom(lk()); const o = W.o; overlay('<div class="cap">⚽ עבור עם הכדור בין הקונוסים הצהובים!</div><div class="timer" id="tm">25</div>');
  ui.innerHTML = ''; const c = document.createElement('div'); c.className = 'ctrl'; ui.appendChild(c); joystick(c);
  const a = document.createElement('div'); a.className = 'acts'; c.appendChild(a); a.insertAdjacentHTML('beforeend', '<div class="msg" id="gs">שערים: 0 / 7</div><div class="small">הגע עד השער בסוף</div>');
  let tl = 25, over = false, gates = 0; const me = o.me, bl = o.ball; let face = new THREE.Vector3(0, 0, -1);
  const base = W.u; W.u = (dt, t) => {
    base(dt, t); if (over) return; const v = readMove(); const sp = 6 * (.6 + S.energy / 250 + S.form / 400);
    const pz = me.position.z;
    if (v.m > .1) { me.position.x += v.x * sp * dt; me.position.z += v.y * sp * dt; face.set(v.x, 0, v.y).normalize(); turnTo(me, Math.atan2(v.x, v.y), dt, 12); runA(me, .9) } else idle(me);
    me.position.x = Math.max(-6, Math.min(6, me.position.x)); me.position.z = Math.min(3, me.position.z);
    bl.position.set(me.position.x + face.x * .55, .11, me.position.z + face.z * .55); bl.rotation.x -= dt * 8 * v.m;
    o.gates.forEach(g => { if (!g.ok && pz > g.z && me.position.z <= g.z) { if (Math.abs(me.position.x - g.x) < 1) { g.ok = 1; gates++; g.r.material.color.set(0x00e060); tone(880, .08, 'triangle', .08) } else { g.ok = -1; g.r.material.color.set(0xff3030); fail() } $('#gs').textContent = `שערים: ${gates} / 7` } });
    if (me.position.z < -38) end();
  };
  const iv = setInterval(() => { if (W.o !== o) return clearInterval(iv); tl--; const e = $('#tm'); if (e) e.textContent = tl; if (tl <= 0) end() }, 1000);
  function end() { if (over) return; over = true; clearInterval(iv); input.x = input.y = 0; const bonus = tl > 0 ? 1 : 0; finish(gates + bonus, 8, `עברת ${gates} מתוך 7 שערים${tl > 0 ? ' והגעת לסוף בזמן ⏱️' : ''}.`) }
}
/* penalties / corners / free kicks */
function kickSeries(opt, done) {
  let i = 0, goals = 0;
  const one = () => {
    if (i >= opt.n) return done(goals);
    WD.wPen(lk(), { stadium: opt.stadium, night: opt.night, gkShirt: opt.gkShirt });
    const o = W.o;
    if (opt.kind === 'corners') { [[8, 2], [92, 2], [8, .45], [92, .45]].forEach(([x, y]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .8), new THREE.MeshBasicMaterial({ color: 0xffe000, transparent: true, opacity: .35 })); m.position.set((x - 50) / 100 * 8, y, -10.9); W.s.add(m) }) }
    let wall = null; if (opt.kind === 'fk') { wall = []; for (let k = 0; k < 4; k++) { const p = person({ shirt: opt.gkShirt || 0x1565c0, shorts: 0xffffff, socks: opt.gkShirt || 0x1565c0, skin: SKIN[k % 5], hair: HAIRC[k % 4] }); p.position.set(-.9 + k * .6, 0, -4); W.s.add(p); wall.push(p) } }
    overlay(`<div class="cap">${opt.title || (opt.kind === 'corners' ? 'כוון לפינות הצהובות' : 'בעיטה')} ${opt.n > 1 ? (i + 1) + '/' + opt.n : ''} · ⚽ ${goals}</div>`);
    const k0 = 25 + Math.random() * 50; let x = Math.random() * 100, dir = 1, sp = (opt.kind === 'pen' ? .055 : .07) + i * .01 + (opt.hard ? .02 : 0), run = true, k = k0, last = 0, t0 = 0, ty = 1.25;
    function loop(ts) { if (!run || W.o !== o) return; if (!t0) t0 = ts; if (last) x += dir * (ts - last) * sp; last = ts; if (x > 100) { x = 100; dir = -1 } if (x < 0) { x = 0; dir = 1 } if (opt.kind !== 'pen') ty = 1.25 + Math.sin((ts - t0) / 380) * (opt.kind === 'fk' ? .95 : .9); k = k0 + Math.sin((ts - t0) / 450) * 12; o.kx = k; o.tx = x; o.ty = ty; requestAnimationFrame(loop) }
    requestAnimationFrame(loop);
    btns([{ t: 'לבעוט! ⚽', c: 'go big', f: () => { } }], opt.kind === 'corners' ? 'לחץ כשהמטרה בתוך ריבוע צהוב' : opt.kind === 'fk' ? 'מעל החומה ורחוק מהשוער!' : 'כוון רחוק מהשוער ולחץ');
    const b = ui.querySelector('.btn'); b.onclick = null;
    b.onpointerdown = e => {
      e.preventDefault(); if (!run) return; run = false; tone(180, .1, 'triangle', .1);
      const reach = opt.hard ? 14 : 12; const nerv = opt.pressure ? (100 - S.form) / 12 + (S.morale < 40 ? 4 : 0) : 0; x += (Math.random() - .5) * nerv;
      let res; if (x < 6 || x > 94) res = 'miss'; else if (ty > 2.3) res = 'over'; else if (wall && x > 38 && x < 62 && ty < 1.85) res = 'save'; else if (Math.abs(x - k) < reach && ty < 2.15 && Math.random() < .5) res = 'save'; else res = 'goal'; // keeper reads it, but most shots still go in
      let counts = res === 'goal'; if (opt.kind === 'corners' && res === 'goal') counts = (x < 20 || x > 80) && (ty > 1.6 || ty < .85);
      o.kick = { t: 0, x, kx: k, res, dive: k + (Math.random() < .5 ? -30 : 30) };
      setTimeout(() => {
        if (counts) { goals++; win(); roar(1.2, .2); expr(o.me, 'happy'); o.celebrate = 2.5; o.me.rotation.y = 0; o.placed = 0; play(o.me, rnd(CELEB), .3) } else { fail(); expr(o.me, 'sad') }
        const t = res === 'goal' ? (counts ? 'גוווול! ⚽🔥' : 'גול – אבל לא בפינה') : res === 'save' ? (wall && Math.abs(x - 50) < 12 ? 'נבלם בחומה 🧱' : 'השוער הדף! 🧤') : res === 'over' ? 'מעל המשקוף! 😬' : 'החטאה! עף החוצה';
        i++; btns([{ t: i < opt.n ? 'לבעיטה הבאה ⚽' : 'המשך', c: 'go', f: one }], t);
      }, 700);
    };
  };
  one();
}

/* ================= evenings + events ================= */
function pickEvent(when) {
  const ctx = { preMatch: DAYS[S.day].pre, oppName: TEAMS[nextOpp()].n }; S.usedEv = S.usedEv || {};
  const list = EVENTS.filter(e => e.when === when && !S.usedEv[e.id] && (!e.cond || e.cond(S, ctx)));
  if (!list.length) return null; const pre = list.filter(e => e.cond && ctx.preMatch && /party|rival|captain/.test(e.id)); return (pre.length && Math.random() < .7) ? rnd(pre) : rnd(list);
}
function runEvent(ev, done) {
  S.usedEv[ev.id] = 1; if (ev.social) return phoneEvent(ev, done); const ctx = { preMatch: DAYS[S.day].pre, oppName: TEAMS[nextOpp()].n };
  card(ev.av, ev.who, ev.title, typeof ev.text === 'function' ? ev.text(S, ctx) : ev.text); tone(660, .1, 'triangle', .08); setTimeout(() => tone(880, .15, 'triangle', .08), 120);
  choice(ev.ch, '', c => {
    ui.innerHTML = ''; // no stale buttons while the scene loads
    if (c.act === 'adshoot') { fx(c.e); return adShoot(() => { WD.wHome(lk(), true, S.own); done() }) }
    fx(c.e); if (c.set) Object.assign(S.flags, c.set);
    if (c.news && Math.random() < c.news.p) S.news.push({ day: S.absDay + c.news.d, h: c.news.h, x: c.news.x, e: c.news.e });
    const idx = ev.ch.indexOf(c), hub0 = ev.when === 'hub', w0 = W.o;
    playScene(ev, idx, () => { if (!hub0 && W.o !== w0) WD.wHome(lk(), true, S.own); card(ev.av, ev.who, ev.title, c.r); cont('המשך ←', done) });
  });
}
/* ---------- interactive TV-commercial shoot ---------- */
function adShoot(done) { setMood('party');
  WD.wStudio(lk()); const o = W.o; let score = 0, take = 0;
  const VF = (t) => `<div class="vf"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i><span class="rec">● REC</span><span class="tk">🎬 ${t}</span></div>`;
  const dir = (t, cb) => { overlay(VF('הכנות') + talkHTML('🎬', 'הבמאית נועה')); say(t, o.dir); cont('מוכן! 🎥', cb) };
  const clap = (n, cb) => { overlay(VF('טייק ' + n)); o.clap(); tone(900, .05); setTimeout(() => { bigText('אקשן! 🎬', '#ffd400', 800); cb() }, 700) };
  const rate = (pts, good, mid, bad) => { score += pts; const t = pts >= 3 ? good : pts >= 2 ? mid : bad; o.flash(); shutter(); setTimeout(() => { overlay(VF('קאט!') + talkHTML('🎬', 'הבמאית נועה')); say(t, o.dir); expr(o.dir, pts >= 2 ? 'happy' : 'sad'); cont('לטייק הבא ▶', next) }, 1300) };
  const steps = [
    // 1. the pose: hit the button when the spotlight is perfect
    () => dir('טייק ראשון: פוזה עם הפחית! לחץ בדיוק כשהאור הופך לירוק ✨', () => clap(1, () => {
      ovAdd('<div class="aim"><div class="ringc" id="rc"></div><div class="small" style="text-align:center;margin-top:6px">⏱️ חכה לירוק</div></div>'); let ok = 0, over = false; const t0 = performance.now();
      const loop = () => { if (over) return; const ph = ((performance.now() - t0) / 1100) % 1; ok = ph > .58 && ph < .78; const rc = $('#rc'); if (rc) rc.style.borderColor = ok ? '#2fc56e' : '#ff4d4d'; o.spot(ok); requestAnimationFrame(loop) }; loop();
      ui.innerHTML = ''; const row = document.createElement('div'); row.style.cssText = 'display:flex;gap:6px'; ui.appendChild(row);
      [['😎 פוזה מגניבה', 'cocky'], ['👍 חיוך גדול', 'happyG'], ['💪 פוזת אלוף', 'ack']].forEach(([t, clip]) => { const b = mk(t, 'go'); b.style.flex = '1'; b.onclick = () => { if (over) return; over = true; onceAt(o.me, clip, 0, 'idle'); o.can(true); rate(ok ? 3 : 1, 'מושלם! זה הפריים של הקמפיין 📸', '', 'אוי, מצמצת... נעבור הלאה'); }; row.appendChild(b) });
    })),
    // 2. the slogan: pick the line that sells
    () => dir('טייק שני: תגיד את הסלוגן למצלמה. תבחר את המשפט הכי משכנע!', () => clap(2, () => {
      const lines = shuffle([['״ספורט פלוס – האנרגיה של האלופים!״', 3], ['״זה... טעים. די טוב, נראה לי.״', 1], ['״אני שותה את זה גם בהפסקות 😉״', 2]]);
      choice(lines.map(([t, p]) => ({ t, p })), '🎤 מה אומרים למצלמה?', c => { talk(o.me, 2.5); say(c.t, o.me); setTimeout(() => rate(c.p, 'וואו, צמרמורת! הסלוגן הזה יהיה בכל מקום 🔥', 'נחמד. יעבור בעריכה 👍', 'אהממ... נצטרך את זה שוב בפוסט 😅'), 1800) });
    })),
    // 3. the action shot: kick the ball into the glowing box
    () => dir('טייק אחרון: בעיטה לתוך הקופסה הזוהרת. כוון ובעט! ⚽', () => clap(3, () => {
      let x = 0, dir2 = 1, over = false; o.target(true);
      const loop = () => { if (over) return; x += dir2 * .022; if (Math.abs(x) > 1) dir2 *= -1; o.aim(x); requestAnimationFrame(loop) }; loop();
      btns([{ t: '⚽ לבעוט!', c: 'go big', f: () => { over = true; const hit = Math.abs(x - o.boxX()) < .28; onceAt(o.me, 'kick', .25, 'idle'); setTimeout(() => o.shoot(x, hit), 180); setTimeout(() => { if (hit) { win(); bigText('בול בקופסה! 🎯', '#7cff7c') } else fail(); rate(hit ? 3 : 1, 'אין דברים כאלה! הצוות מוחא כפיים 👏', '', 'קרוב... נשתמש בטייק מהחזרה') }, 900) } }], 'כוון את החץ לקופסה');
    })),
  ];
  const next = () => {
    if (take < steps.length) return steps[take++]();
    const bonus = Math.round(score / 9 * 6000 / 500) * 500, fans = 4 + score;
    o.flash(); overlay(VF('עטיפה!')); card('🎬', 'סוף יום צילום', `₪${(12000 + bonus).toLocaleString()}`, `שכר ₪12,000 + בונוס ביצוע ₪${bonus.toLocaleString()} · ציון: ${score}/9 ${score >= 8 ? '⭐⭐⭐' : score >= 5 ? '⭐⭐' : '⭐'}`);
    fx({ money: 12000 + bonus, fans }); onceAt(o.me, score >= 6 ? 'happyG' : 'sigh', 0, 'idle');
    if (score >= 7) S.news.push({ day: S.absDay + 1, h: `${S.look.name} כוכב הפרסומת החדשה!`, x: 'הקמפיין של ספורט פלוס עלה לאוויר והפך ויראלי תוך שעות.', e: { fans: 3 } });
    cont('הביתה 🏠', done);
  };
  next();
}
/* ---------- eat / drink: tap for every bite, the food sits in his hand and shrinks ---------- */
let CANT = null; const canT = () => CANT || (CANT = ctex(128, 64, g => { const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, '#9a0f15'); gr.addColorStop(.5, '#e53935'); gr.addColorStop(1, '#9a0f15'); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); g.fillStyle = '#ffd400'; g.font = '900 22px Heebo,Arial'; g.textAlign = 'center'; g.fillText('⚡ PLUS', 64, 40) }));
/* put an object into the right palm: between the wrist and the knuckles, a little toward the palm, axis along the thumb (like a real grip) */
function placeInHand(p, obj, upright) {
  const b = p.userData.b, hb = b.RightHand, mid = b.RightHandMiddle1 || b.RightHandIndex1, th = b.RightHandThumb1; p.updateMatrixWorld(true);
  const H = hb.getWorldPosition(new THREE.Vector3()), M = mid ? mid.getWorldPosition(new THREE.Vector3()) : H.clone().add(new THREE.Vector3(0, -.08, 0)), T = th ? th.getWorldPosition(new THREE.Vector3()) : H.clone();
  const fwd = M.clone().sub(H).normalize(), thumb = T.clone().sub(H); const side = thumb.clone().sub(fwd.clone().multiplyScalar(thumb.dot(fwd))).normalize();
  const palm = new THREE.Vector3().crossVectors(fwd, side).normalize(); // palm normal (sign picked so the object sits on the thumb side of the palm)
  const pos = H.clone().lerp(M, 1.05).addScaledVector(palm, -.035);
  obj.position.copy(pos); if (upright) obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), side); W.s.add(obj); hb.attach(obj);
}
function eatScene(p, emoji, bites, title, done) {
  const u = p.userData; const spr = emoji === '🥤' ? (() => { const g = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(.033, .033, .12, 18), new THREE.MeshStandardMaterial({ map: canT(), metalness: .6, roughness: .3 })); g.add(c); const top = new THREE.Mesh(new THREE.CylinderGeometry(.03, .033, .012, 18), new THREE.MeshStandardMaterial({ color: 0xcccccc, metalness: 1, roughness: .2 })); top.position.y = .066; g.add(top); return g })() : WD.emojiSprite(emoji, .15); p.updateMatrixWorld(true); const hb = u.b.RightHand; placeInHand(p, spr, emoji === '🥤');
  const s0 = spr.scale.x; let a = 0, tgt = 0, n = 0, busy = false;
  const baseU = W.u, wo = W.o, cp = new THREE.Vector3(); let camOn = true, camS = null; W.u = (dt, t) => { baseU && baseU(dt, t); if (!camOn || W.o !== wo) return; const ry = p.rotation.y, wp2 = p.getWorldPosition(new THREE.Vector3()); cp.set(wp2.x + Math.sin(ry + .6) * 1.7, wp2.y + 1.55, wp2.z + Math.cos(ry + .6) * 1.7); if (!camS) camS = W.c.position.clone(); camS.lerp(cp, Math.min(1, dt * 4)); W.c.position.copy(camS); W.c.lookAt(wp2.x, wp2.y + 1.3, wp2.z) };
  const prev = u.extra; u.extra = (dt, t) => { prev && prev(dt, t); a += (tgt - a) * Math.min(1, dt * 9); const cs = [0, 0, 1.1]; ['Index', 'Middle', 'Ring', 'Pinky'].forEach(f => [1, 2, 3].forEach(j => bend(p, { ['RightHand' + f + j]: cs }))); bend(p, { RightHandThumb1: [0, 0, 0], RightHandThumb2: [cs[0] * .5, cs[1] * .5, cs[2] * .5] }); const st = !u.sit; bend(p, { RightForeArm: [0, 0, (st ? -2.3 : -1.55) * a], RightArm: [0, 0, (st ? -.4 : -.2) * a], Head: [.12 * a, 0, 0] }) };
  ui.innerHTML = `<div class="msg">${title}</div>`; const word = emoji === '🥤' ? 'שלוק' : 'ביס'; const b = mk(`${emoji} ${word}! (${bites})`, 'go big'); ui.appendChild(b);
  b.onpointerdown = e => { e.preventDefault(); if (busy) return; busy = true; tgt = 1; tone(500, .04); setTimeout(() => { n++; if (emoji !== '🥤') spr.scale.setScalar(s0 * Math.max(.15, 1 - n / bites)); tone(300, .06, 'triangle', .05); tgt = 0; b.innerHTML = n >= bites ? '😋 טעים!' : `${emoji} ${word}! (${bites - n})`; setTimeout(() => { busy = false; if (n >= bites) { u.extra = prev; camOn = false; if (W.o === wo) W.u = baseU; spr.parent && spr.parent.remove(spr); win(); done() } }, 380) }, 420) };
}
/* ---------- scrolling the phone till late: swipe through the feed, the clock runs ---------- */
function scrollPhone(done) { setMood('night');
  W.o.phoneMode = true; const posts = [['@goal_tv', '📺', 'הגול של השבוע – מטורף!! 🔥'], ['@memes_il', '😂', 'כשהמאמן אומר ״עוד סיבוב אחרון״'], ['@leagueil', '🏆', 'טבלת הליגה המעודכנת'], ['@fashion', '👟', 'נעלי הכדורגל החדשות יצאו'], ['@chef_tom', '🍕', 'פיצה ב-3 דקות 🤤'], ['@travel', '🏝️', 'הכי יפה בעולם'], ['@cats', '🐱', 'חתול שומר שער'], ['@news', '📰', 'השחקן שכולם מדברים עליו'], ['@music', '🎧', 'השיר שכולם שומעים'], ['@gym', '💪', '100 שכיבות שמיכה ביום'], ['@fans', '📣', 'הקהל שר את השם שלך!'], ['@night', '🌙', 'מישהו עוד ער? 😴']];
  ov.innerHTML = `<div class="phoneui"><div class="pbar">FootyGram · <span id="clk">22:30</span></div><div class="pfeed" id="pf" style="overflow-y:auto;touch-action:none;min-height:0;transition:none;pointer-events:auto">${posts.map(([u, a, t], i) => `<div class="post"><div class="ph"><span class="pav">${a}</span><b>${u}</b></div><div class="pt">${t}</div><div class="pl">❤️ ${(i * 731 + 211) % 9000}</div></div>`).join('')}</div></div>`;
  ui.innerHTML = '<div class="msg">👆 גרור את הפיד למעלה (או לחץ ⬇️) – השעה רצה...</div>'; const pf = $('#pf'); const pu = ov.querySelector('.phoneui'); pu.style.pointerEvents = 'auto';
  // drag to scroll (works the same on iPhone and desktop)
  let dy = null; pu.onpointerdown = e => { dy = e.clientY; pu.setPointerCapture(e.pointerId) }; pu.onpointermove = e => { if (dy === null) return; pf.scrollTop += (dy - e.clientY) * 1.4; dy = e.clientY; pf.onscroll() }; pu.onpointerup = pu.onpointercancel = () => { dy = null };
  const dn = mk('⬇️ לגלול', 'go big'); ui.appendChild(dn); dn.onclick = () => { const s0 = pf.scrollTop, t0 = performance.now(); const an = () => { const k = Math.min(1, (performance.now() - t0) / 350); pf.scrollTop = s0 + k * pf.clientHeight * .7; pf.onscroll(); if (k < 1) requestAnimationFrame(an) }; an(); tone(900, .02) };
  let maxS = 0; pf.onscroll = () => { maxS = Math.max(maxS, pf.scrollTop / Math.max(1, pf.scrollHeight - pf.clientHeight)); const m = 22 * 60 + 30 + Math.round(maxS * 150), e = $('#clk'); if (e) e.textContent = `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; if (Math.random() < .2) tone(1400, .01, 'square', .01); if (maxS > .95 && !pf.done) { pf.done = 1; btns([{ t: '😵 01:00... לכבות את הטלפון', c: 'go', f: () => { W.o.phoneMode = false; done() } }], 'אופס, כבר אחת בלילה') } };
}
/* ---------- mini-games used by event scenes ---------- */
function tapGame(title, need, secs) { return new Promise(res => { let n = 0, over = false, tl = secs; ovAdd(`<div class="timer" id="tm2" style="top:76px">${tl}</div>`); ui.innerHTML = `<div class="msg">${title}</div><div class="prog"><div id="pg2"></div></div>`; const b = mk('👆 הקש מהר!', 'go big'); ui.appendChild(b);
  b.onpointerdown = e => { e.preventDefault(); if (over) return; n++; tone(300 + n * 25, .03); const p = $('#pg2'); if (p) p.style.width = Math.min(100, n / need * 100) + '%'; if (n >= need) fin(true) };
  const iv = setInterval(() => { tl--; const e = $('#tm2'); if (e) e.textContent = tl; if (tl <= 0) fin(false) }, 1000);
  function fin(ok) { if (over) return; over = true; clearInterval(iv); const e = $('#tm2'); e && e.remove(); ok ? win() : fail(); res(ok) } }) }
function beatGame(title, beats, onHit) { return new Promise(res => { let hits = 0, over = false, tapped = -1; const T = 900, t0 = performance.now(); ovAdd('<div class="aim" id="aim2"><div class="ringc" id="rc2"></div></div>'); ui.innerHTML = `<div class="msg">${title}</div>`; const b = mk('🎵 עכשיו!', 'gold big'); ui.appendChild(b);
  const loop = () => { if (over) return; const el = performance.now() - t0, beat = Math.floor(el / T), ph = (el % T) / T, on = ph > .7 || ph < .08; const rc = $('#rc2'); if (rc) { rc.style.borderColor = on ? '#2fc56e' : '#ff4d4d'; rc.style.transform = `scale(${on ? 1.15 : .9})` } if (beat >= beats) { over = true; const a = $('#aim2'); a && a.remove(); return res(hits) } requestAnimationFrame(loop) }; loop();
  b.onpointerdown = e => { e.preventDefault(); if (over) return; const el = performance.now() - t0, beat = Math.round(el / T), ph = (el % T) / T; if (beat === tapped) return; tapped = beat; if (ph > .7 || ph < .08) { hits++; tone(880, .05); onHit && onHit(hits) } else { tone(160, .08, 'sawtooth', .06); pop('לא בקצב 😅', '#ffcc33') } } }) }
function holdGame(title, ms) { return new Promise(res => { let t0 = 0, raf = 0, fin = false; ui.innerHTML = `<div class="msg">${title}</div><div class="prog"><div id="pg3"></div></div>`; const b = mk('🎙️ החזק כדי להקליט', 'go big'); ui.appendChild(b);
  const tick = () => { const p = Math.min(1, (performance.now() - t0) / ms); $('#pg3').style.width = p * 100 + '%'; if (p >= 1) { fin = true; win(); return res(true) } raf = requestAnimationFrame(tick) };
  b.onpointerdown = e => { e.preventDefault(); if (fin) return; t0 = performance.now(); b.textContent = '🔴 מקליט...'; tick() };
  const up = () => { if (fin || !t0) return; cancelAnimationFrame(raf); b.textContent = '🎙️ החזק כדי להקליט'; $('#pg3').style.width = '0%'; pop('נקטע! תחזיק עד הסוף', '#ffcc33'); t0 = 0 }; b.onpointerup = up; b.onpointerleave = up; b.onpointercancel = up; b.oncontextmenu = e => e.preventDefault() }) }
function slideGame(title, label) { return new Promise(res => { ui.innerHTML = `<div class="msg">${title}</div><div class="slider" id="sl"><span>${label}</span><div class="knob" id="kn">⬅</div></div>`; const sl = $('#sl'), kn = $('#kn'); let down = false, x0 = 0, x = 0, fin = false; const max = () => sl.clientWidth - kn.clientWidth - 8;
  kn.onpointerdown = e => { if (fin) return; down = true; kn.setPointerCapture(e.pointerId); x0 = e.clientX };
  kn.onpointermove = e => { if (!down) return; x = Math.max(0, Math.min(max(), x0 - e.clientX)); kn.style.transform = `translateX(${-x}px)` };
  kn.onpointerup = kn.onpointercancel = () => { down = false; if (x >= max() - 6) { fin = true; win(); res(true) } else { x = 0; kn.style.transform = '' } } }) }
const sleep = ms => new Promise(r => setTimeout(r, ms));
/* ---------- every evening/hub decision becomes a short playable scene ---------- */
async function playScene(ev, i, done) {
  const L = lk(), go = (t, f) => cont(t || 'המשך ←', f);
  const A = (p, c) => p && (p.userData.sit ? talk(p, 2.2) : onceAt(p, c, 0, 'idle'));
  const up = p => { p.userData.sit = false; p.position.y = 0 };
  try {
    switch (ev.id) {
      case 'party': {
        if (i === 2) { WD.wSet('living', L, {}); overlay('<div class="cap">🛋️ ערב רגוע בבית</div>'); say('ערב שקט, סדרה ולישון מוקדם. הגוף מודה לך.'); return go('לישון 😴', done) }
        WD.wSet('club', L); setMood('party'); const o = W.o; overlay('<div class="cap">🪩 המסיבה בשיאה – רקוד בקצב!</div>');
        const moves = ['dance', 'rumba', 'dance2', 'breakdance', 'cartwheel', 'dance'];
        const hits = await beatGame(i === 0 ? 'לחץ כשהעיגול ירוק – תראה להם איך רוקדים!' : 'רק שעה... תרקוד כמה שירים', i === 0 ? 8 : 4, h => play(o.me, moves[h % moves.length], .2));
        pop(`${hits} מהלכים מושלמים 🕺`, '#fff');
        if (i === 0) { overlay('<div class="cap">🕓 04:00 לפנות בוקר...</div>'); say('עוד שיר אחד... ועוד אחד...') } else { play(o.me, 'idle', .3); overlay('<div class="cap">🚕 מונית הביתה ב-23:30</div>'); say('יצאת בזמן. חכם.') }
        return go('המשך ←', done);
      }
      case 'hospital': {
        if (i === 2) return done();
        if (i === 1) { WD.wSet('living', L, {}); overlay('<div class="cap">📱 הודעה קולית ליותם</div>'); const o = W.o; up(o.me); o.me.position.set(-.2, 0, -1.4); o.me.rotation.y = .8; play(o.me, 'phone'); const ok = await holdGame('החזק ודבר אליו 3 שניות – תן לו כוח!', 3000); if (ok) say('״יותם, אתה האלוף האמיתי! מחכה לראות אותך ביציע 💪״'); return go('לשלוח ✔', done) }
        WD.wSet('hospital', L); setMood('calm'); const o = W.o; overlay('<div class="cap">🏥 בית החולים – יותם מחכה לך</div>'); o.walkTo = new THREE.Vector3(.4, 0, -1.5); await sleep(2800);
        overlay('<div class="cap">🏥 בית החולים</div>' + talkHTML('🧒', 'יותם')); say('״וואו... זה באמת אתה?!״', o.ppl.kid); await sleep(1300);
        autograph(() => { A(o.ppl.kid, 'happyG'); A(o.ppl.mom, 'happyG'); overlay('<div class="cap">❤️</div>' + talkHTML('🧒', 'יותם')); say('״זה היום הכי טוב שלי!!״', o.ppl.kid); setTimeout(() => go('המשך ←', done), 1500) }, 'shirt');
        return;
      }
      case 'grandma': {
        if (i === 1) return gymSession('strength', done);
        WD.wSet('living', L, { cake: true }); setMood('party'); const o = W.o; overlay('<div class="cap">🎂 יום הולדת 80 לסבתא!</div>' + talkHTML('👵', 'סבתא')); say('״הנכד הכדורגלן שלי הגיע!״', o.ppl.gm); A(o.ppl.gm, 'happyG');
        await sleep(1500); overlay('<div class="cap">🎂 עזור לסבתא לכבות את הנרות!</div>' + talkHTML('👵', 'סבתא'));
        const ok = await tapGame('נשוף! הקש מהר כדי לכבות את כל 8 הנרות', 16, 5);
        o.flames.forEach((f, k) => setTimeout(() => f.visible = false, k * 60)); ['gm', 'dad', 'sis'].forEach(k => A(o.ppl[k], k === 'gm' ? 'happyG' : 'jump')); A(o.me, 'happyG'); tone(660, .1); setTimeout(() => tone(880, .2), 150);
        say(ok ? '״הכי טוב! ממש כמו בעיטה לחיבורים!״ 🎉' : '״נשארו שניים... לא נורא, אהוב שלי ❤️״', o.ppl.gm); return go('המשך ←', done);
      }
      case 'gaming': {
        if (i === 2) { WD.wBed(L, true); overlay('<div class="cap">😴 לישון מוקדם</div>'); return go('המשך ←', done) }
        WD.wSet('living', L, { mate: true }); const o = W.o; overlay('<div class="cap">🎮 טורניר FC – אתה מול ג׳ימי</div>');
        let wins = 0; const games = i === 0 ? 3 : 1;
        for (let g = 0; g < games; g++) { const ok = await tapGame(`משחק ${g + 1}/${games}: הקש מהר על השלט כדי לבעוט לשער!`, 14, 4); if (ok) { wins++; o.sc0 = (o.sc0 || 0) + 1; pop('ניצחת! ⚽', '#7cff7c'); talk(o.ppl.mate, 1.5) } else { o.sc1 = (o.sc1 || 0) + 1; pop('ג׳ימי ניצח 😤', '#ffcc33') } await sleep(600) }
        overlay(`<div class="cap">${i === 0 ? '🕒 03:00... העיניים נעצמות' : '🎮 משחק אחד וזהו'}</div>`); say(`${wins}/${games} ניצחונות 🎮`); return go('המשך ←', done);
      }
      case 'agent': {
        if (i === 2) return done();
        if (i === 1) { WD.wOffice(L); const c = W.o.coach; overlay(talkHTML('🧑‍🏫', 'המאמן רוני')); say('״תודה שסיפרת לי. זה אומר המון. אתה חלק מהבית הזה.״', c); A(c, 'nod'); return go('המשך ←', done) }
        WD.wSet('cafe', L, { who: 'agent' }); const o = W.o; overlay('<div class="cap">🤫 פגישה סודית בבית קפה</div>' + talkHTML('🕴️', 'הסוכן')); say('״רק חתימה קטנה על המפית. בינינו.״', o.ppl.other);
        await sleep(1500); autograph(() => { A(o.ppl.other, 'happyG'); setTimeout(() => go('המשך ←', done), 900) }, 'napkin'); return;
      }
      case 'sponsor': {
        WD.wSet('cafe', L, { who: 'agent' }); const o = W.o; overlay('<div class="cap">💼 פגישה עם נציג החסות</div>' + talkHTML('💼', 'נציג ספורט פלוס'));
        if (i === 1) { say('״חבל... ההצעה תישאר פתוחה.״', o.ppl.other); A(o.ppl.other, 'sigh'); return go('המשך ←', done) }
        say('״חתום כאן ואתה הפנים של המותג!״', o.ppl.other); await sleep(1300); autograph(() => { A(o.ppl.other, 'happyG'); setTimeout(() => go('המשך ←', done), 900) }, 'contract'); return;
      }
      case 'journalist': {
        WD.wSet('cafe', L, { who: 'journalist' }); const o = W.o; overlay('<div class="cap">🎤 עיתונאי תופס אותך</div>' + talkHTML('🎤', 'עיתונאי'));
        say('״אז מה באמת קרה בחדר ההלבשה?״', o.ppl.other); await sleep(1700);
        if (i === 0) { say('״הכל טוב אצלנו. אנחנו משפחה.״', o.me); A(o.ppl.other, 'nod') }
        else if (i === 1) { say('״אין תגובה.״', o.me); tone(120, .2, 'square', .1); A(o.ppl.other, 'think') }
        else { expr(o.me, 'angry'); say('״תעזוב אותי בשקט!!״', o.me); A(o.ppl.other, 'angry') }
        await sleep(1800); return go('המשך ←', done);
      }
      case 'hamstring': { if (i === 0) return gymSession('massage', done); if (i === 2) return gymSession('ice', done); return done() }
      case 'friend_money': {
        WD.wSet('cafe', L, {}); const o = W.o; overlay('<div class="cap">☕ עידן מחכה בבית הקפה</div>' + talkHTML('🙏', 'עידן'));
        if (i === 1) { say('״מבין, אחי. בלי ברוגז.״', o.ppl.other); A(o.ppl.other, 'sigh'); return go('המשך ←', done) }
        say('״אתה מציל אותי...״', o.ppl.other); await slideGame('העברה באפליקציה: ₪3,000 לעידן', 'החלק לאישור'); A(o.ppl.other, 'happyG'); say('״לא אשכח לך את זה!״', o.ppl.other); return go('המשך ←', done);
      }
      case 'podcast': {
        if (i === 2) return done();
        WD.wSet('podcast', L); const o = W.o; overlay('<div class="cap">🎙️ ON AIR</div>' + talkHTML('🎧', 'המגיש'));
        const qs = [['״מה הכי קשה בלהיות שחקן צעיר?״', ['הלחץ מבחוץ', 'הקימה בבוקר 😂']], ['״מי הכי מצחיק בחדר ההלבשה?״', ['ג׳ימי, בלי ספק', 'המאמן, כשהוא לא שם לב 😂']], ['״איפה אתה רואה את עצמך בעוד 5 שנים?״', ['בנבחרת', 'על החוף עם קוקטייל 😂']]];
        for (const [q, a] of qs) { say(q, o.ppl.host); const pick = await new Promise(r => choice(a.map(t => ({ t: '💬 ' + t })), '', r)); say(pick.t.slice(3), o.me); A(o.ppl.host, pick.t.includes('😂') ? 'happyG' : 'nod'); await sleep(1700) }
        return go('סיום הפרק ✔', done);
      }
      case 'captain': {
        WD.wSet('locker', L, { coach: true }); const o = W.o; overlay('<div class="cap">🎖️ חדר ההלבשה</div>' + talkHTML('🧑‍🏫', 'המאמן רוני'));
        if (i === 1) { say('״מכבד את ההחלטה. בפעם הבאה.״', o.ppl.coach); A(o.ppl.coach, 'nod'); return go('המשך ←', done) }
        say('״הסרט הזה שלך. תוביל אותם!״', o.ppl.coach); await sleep(1400);
        await tapGame('הקש כדי לענוד את סרט הקפטן', 6, 6);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(.065, .065, .08, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xffd400, side: THREE.DoubleSide })); const ub = o.me.userData.b.LeftArm; o.me.updateMatrixWorld(true); band.position.copy(ub.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(.12, -.05, 0)); band.rotation.z = PI / 2; W.s.add(band); ub.attach(band);
        ['alon', 'jimmy', 'dani', 'moshe', 'yossi'].forEach((k, n) => setTimeout(() => { const p = o.ppl[k]; up(p); A(p, n % 2 ? 'jump' : 'happyG') }, n * 150)); roar(1, .15); bigText('קפטן! ©️', '#ffd400');
        return go('המשך ←', done);
      }
      case 'coachfire': {
        if (i === 1) return done();
        WD.wSet('locker', L); const o = W.o; overlay('<div class="cap">📣 נאום בחדר ההלבשה</div>');
        say('״חבר׳ה! המאמן נלחם בשבילנו – עכשיו תורנו!״', o.me);
        const ok = await tapGame('הלהב אותם! הקש מהר כדי להרים את האווירה', 18, 6);
        ['alon', 'jimmy', 'dani', 'moshe', 'yossi'].forEach((k, n) => setTimeout(() => { const p = o.ppl[k]; if (ok) { up(p); A(p, 'jump') } else A(p, 'think') }, n * 120)); if (ok) roar(1.2, .2);
        say(ok ? 'כל החדר צועק! 🔥' : 'חלק השתכנעו... חלק פחות.'); return go('המשך ←', done);
      }
      case 'car': {
        if (i === 1) return done();
        WD.wDrive(Object.assign({}, L, { carCol: 0xf5c400 })); const o = W.o; o.total = 220; overlay('<div class="cap">🏎️ נסיעת מבחן ברכב החדש!</div>');
        ui.innerHTML = ''; const G = mk('🦶 גז (החזק)', 'go big'); ui.appendChild(G); G.onpointerdown = e => { e.preventDefault(); o.gas = 1 }; const off = () => o.gas = 0; G.onpointerup = off; G.onpointerleave = off; G.oncontextmenu = e => e.preventDefault();
        await new Promise(r => { const iv = setInterval(() => { if (W.o !== o || o.dist >= o.total) { clearInterval(iv); r() } }, 200) }); o.gas = 0; win(); bigText('איזה רכב! 😍', '#7cff7c'); return go('המשך ←', done);
      }
      case 'newguy': {
        const o = W.o; const m = o.mates && o.mates[0]; if (!m) return done();
        if (i === 0) { m.position.set(o.me.position.x + 1, 0, o.me.position.z); m.rotation.y = -PI / 2; o.me.rotation.y = PI / 2; A(m, 'ack'); A(o.me, 'happyG'); say('״ברוך הבא, אח! נעשה פה דברים גדולים.״', o.me); return go('המשך ←', done) }
        bigText('🏁 תחרות ראש בראש!', '#ffd400'); return sprintRace(m, 'השחקן החדש', done);
      }
      case 'fight': {
        const o = W.o, [a, b] = o.mates || []; if (!a || !b) return done();
        a.position.set(o.me.position.x + 1.2, 0, o.me.position.z - 1); b.position.set(o.me.position.x + 2, 0, o.me.position.z - 1); a.rotation.y = PI / 2; b.rotation.y = -PI / 2; A(a, 'angry'); A(b, 'angry');
        if (i === 0) { const ok = await tapGame('הפרד ביניהם! הקש מהר', 12, 5); A(a, ok ? 'sigh' : 'trip'); A(b, ok ? 'ack' : 'angry'); say(ok ? 'הצלחת להרגיע. המאמן ראה הכל 👏' : 'לקח זמן... אבל נרגעו.') }
        else if (i === 1) { A(o.me, 'angry'); setTimeout(() => A(a, 'trip'), 500); say('המאמן שורק בזעם! 😡') }
        else say('אתה מתרחק. הצעקות ממשיכות מאחוריך...');
        await sleep(1200); return go('המשך ←', done);
      }
      default: return done();
    }
  } catch (e) { console.warn(e); done() }
}
/* ---------- free afternoon in Paris: walk the city, call friends, eat, party, selfies ---------- */
const FRIENDS = [['jimmy', 'ג׳ימי'], ['alon', 'אלון'], ['dani', 'דני'], ['moshe', 'משה']];
function paris(res) {
  setMood('calm'); WD.wParis(lkOut()); const o = W.o; o.mode = 'walk'; o.friends = []; o.fanT = 12; S.time = Math.max(S.time, 14 * 60);
  if (res) { const at = typeof res.at === 'string' ? (o.st[res.at] && o.st[res.at].out) || o.start : res.at; o.me.position.set(at[0], o.groundY(at[0], at[1]), at[1]); { const sn = typeof res.at === 'string' && o.st[res.at] && o.st[res.at].n; o.me.rotation.y = sn ? Math.atan2(-sn[1], sn[0]) : 0 } (res.friends || []).forEach(([id, n], i) => { const f = mkFriend(id); f.userData.fid = id; f.userData.name2 = n; f.position.set(at[0] + (i ? -1.2 : 1.2), o.groundY(at[0], at[1]), at[1] + 1.2); W.s.add(f); o.friends.push(f) }) }
  const cam = new THREE.Vector3(o.me.position.x, 6, o.me.position.z + 8);
  let yaw = o.me.rotation.y, dist = 8;
  o.camF = (dt) => { const me = o.me; if (o.camSnap) { yaw = me.rotation.y } let dy = me.rotation.y - yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); yaw += dy * Math.min(1, dt * 2.2); const bx = -Math.sin(yaw), bz = -Math.cos(yaw);
    let want = 8; for (let d = 1.2; d <= 8; d += .8) if (!o.walkable(me.position.x + bx * d, me.position.z + bz * d)) { want = Math.max(1.1, d - 1.6); break }
    o.camYaw = yaw; dist += (want - dist) * Math.min(1, o.camSnap ? 1 : dt * (want < dist ? 10 : 2)); const tgt = new THREE.Vector3(me.position.x + bx * dist, me.position.y + 1.7 + dist * .22, me.position.z + bz * dist); cam.lerp(tgt, o.camSnap ? 1 : Math.min(1, dt * 5)); o.camSnap = 0; W.c.position.copy(cam); W.c.lookAt(me.position.x - bx * 3, me.position.y + 1.5, me.position.z - bz * 3) };
  o.camSnap = 1;
  const base = W.u; W.u = (dt, t) => { base(dt, t); if (W.o !== o) return; parisTick(dt, t) };
  parisUI(); if (!res) say('פריז! 🗼 אחר הצהריים חופשי – תטייל, תתקשר לחברים, תאכל משהו טוב');
}
function parisUI() {
  const o = W.o; o.mode = 'walk'; o.near = undefined;
  overlay(`<div class="cap">🗼 פריז · ${fmt(S.time)} · ₪${S.money.toLocaleString()}</div>`);
  ui.innerHTML = ''; const c = document.createElement('div'); c.className = 'ctrl'; ui.appendChild(c); joystick(c);
  const a = document.createElement('div'); a.className = 'acts'; c.appendChild(a);
  const ab = mk('התקרב לטבעת זוהרת', 'gold'); ab.id = 'act'; ab.disabled = true; ab.onclick = () => { click(); if (o.near) parisStation(o.near) }; a.appendChild(ab);
  const tb = mk('💬 לדבר איתה', ''); tb.id = 'talkb'; tb.style.display = 'none'; tb.onclick = () => { click(); if (o.girl) (o.girl.userData.woman ? talkGirl : talkGuy)(o.girl) }; a.appendChild(tb);
  const fb = mk(o.friends.length ? `📞 להתקשר (${o.friends.length})` : '📞 להתקשר', ''); fb.onclick = () => { click(); callFriend() }; a.appendChild(fb);
  if (o.veh) { const db = mk('🚶 לרדת מה' + (o.veh.kind === 'scooter' ? 'קטנוע' : 'רכב'), ''); db.onclick = () => { click(); dismount() }; a.appendChild(db); const sp = document.createElement('div'); sp.id = 'spd'; sp.className = 'small'; sp.style.cssText = 'font:900 22px Heebo;color:#ffd54f;text-align:center'; sp.textContent = '0 קמ״ש'; a.appendChild(sp) }
  else { const vb = mk('🛵 לנהוג', ''); vb.onclick = () => { click(); vehicleMenu() }; a.appendChild(vb); const xb = mk('🚕 מונית', ''); xb.onclick = () => { click(); taxi() }; a.appendChild(xb) }
  const nt = document.createElement('div'); nt.className = 'small'; nt.textContent = 'יש 26 אטרקציות בעיר – חפש את הסמלים 🎨🎠🏀🪩🃏 · 🛍️ קניון · 🍷 ביסטרו · 🎉 מסיבה · 📸 אייפל · 🚇 מטרו'; a.appendChild(nt);
}
/* a Paris taxi to any spot in the city – the streets are big */
function taxi() {
  const o = W.o; if (o.mode !== 'walk') return; o.mode = 'busy'; input.x = input.y = 0; idle(o.me);
  const N = { bistro: '🍷 ביסטרו', cafe: '☕ קפה', bakery: '🥖 מאפייה', mall: '🛍️ קניון', party: '🎉 מסיבה בפארק', eiffel: '📸 אייפל', home: '🚇 מטרו' };
  const L = Object.keys(N).filter(k => o.st[k]).map(k => { const s = o.st[k], d = Math.hypot(s.x - o.me.position.x, s.z - o.me.position.z), cost = Math.max(15, Math.round(d / 6)); return { t: `${N[k]} · ₪${cost}`, k, cost, d } }).filter(x => x.d > 12);
  btns([...L.map(x => ({ t: x.t, f: () => { if (S.money < x.cost) { pop('אין מספיק כסף למונית 💸', '#ff6b6b'); return parisUI() } mod('money', -x.cost); tone(500, .15, 'square', .06); overlay('<div class="cap">🚕 Taxi parisien… « On y va ! »</div>'); const s = o.st[x.k], at = s.out || [s.x + 1.6, s.z]; setTimeout(() => { o.me.position.set(at[0], o.groundY(at[0], at[1]), at[1]); o.me.rotation.y = s.n ? Math.atan2(-s.n[1], s.n[0]) : Math.atan2(-at[0], -at[1]); o.friends.forEach((f, i) => f.position.set(at[0] + (i ? -1.2 : 1.2), o.groundY(at[0], at[1]), at[1] + 1)); addTime(Math.round(x.d / 40) + 5); o.camSnap = 1; parisUI() }, 900) } })), { t: '↩ ביטול', c: 'go', f: parisUI }], 'לאן נוסעים? 🚕');
}
function parisTick(dt, t) {
  const o = W.o, me = o.me; if (o.mode !== 'walk') return;
  if (o.chase) chaseTick(dt, t); if (o.mode !== 'walk') return;
  if (o.veh) { driveTick(dt); o.clk = (o.clk || 0) + dt; let best = null, bd = 2.6; for (const k in o.st) { const s = o.st[k]; const d = Math.hypot(me.position.x - s.x, me.position.z - s.z); if (d < bd) { bd = d; best = k } } if (best !== o.near) { o.near = best; const ab = $('#act'); if (ab) { ab.disabled = !best; ab.innerHTML = best ? o.st[best].txt : 'התקרב לטבעת זוהרת' } } return }
  o.evT = (o.evT ?? 30) - dt; if (o.evT <= 0 && !o.chase) { o.evT = 38 + Math.random() * 30; const r = Math.random(); r < .25 ? startDog() : r < .45 ? startFanChase() : dare() } if (o.mode !== 'walk') return;
  const v0 = readMove(), sp = 5.2 * (.6 + S.energy / 250), ca = (o.camYaw ?? PI) - PI, v = { m: v0.m, x: v0.x * Math.cos(ca) + v0.y * Math.sin(ca), y: -v0.x * Math.sin(ca) + v0.y * Math.cos(ca) };
  if (v.m > .1) { const nx = me.position.x + v.x * sp * dt * v.m, nz = me.position.z + v.y * sp * dt * v.m; if (o.walkable(nx, me.position.z)) me.position.x = nx; if (o.walkable(me.position.x, nz)) me.position.z = nz; turnTo(me, Math.atan2(v.x, v.y), dt, 10); v.m > .6 ? runA(me, .8 + v.m * .4) : walkA(me, 1.2) } else idle(me);
  me.position.y = o.groundY(me.position.x, me.position.z); o.friends.forEach(f => { if (!f.userData.sit) f.position.y = o.groundY(f.position.x, f.position.z) });
  // friends follow a few steps behind
  o.friends.forEach((f, i) => { const tgt = me.position.clone().add(new THREE.Vector3(Math.sin(me.rotation.y + PI + (i ? -.6 : .6)) * 1.6, 0, Math.cos(me.rotation.y + PI + (i ? -.6 : .6)) * 1.6)); const d = tgt.clone().sub(f.position); d.y = 0; const L = d.length(); if (L > .25) { f.position.addScaledVector(d.normalize(), Math.min(L, dt * (L > 3 ? 6 : 3.5))); turnTo(f, Math.atan2(d.x, d.z), dt, 8); L > 3 ? runA(f, 1) : walkA(f, 1.1) } else { idle(f); turnTo(f, me.rotation.y, dt, 3) } });
  // cars honk if you stand on the road in front of them
  o.cars.forEach(c => { const u = c.userData; const rx = me.position.x - c.position.x, rz = me.position.z - c.position.z, al = rx * u.fx + rz * u.fz, lat = Math.abs(rx * u.fz - rz * u.fx); if (al > 0 && al < 7 && lat < 1.5) { u.v = Math.max(0, u.v - dt * 30); if (!u.honk) { u.honk = 1; tone(380, .25, 'square', .08); setTimeout(() => tone(320, .3, 'square', .08), 280); pop('🚗 Attention ! תיזהר בכביש', '#ffcc33'); setTimeout(() => u.honk = 0, 3000) } } else if (u.v < u.v0) u.v = Math.min(u.v0, u.v + dt * 6) });
  let best = null, bd = 1.8; for (const k in o.st) { const s = o.st[k]; const d = Math.hypot(me.position.x - s.x, me.position.z - s.z); if (d < bd) { bd = d; best = k } }
  if (best !== o.near) { o.near = best; const ab = $('#act'); if (ab) { ab.disabled = !best; ab.innerHTML = best ? o.st[best].txt : 'התקרב לטבעת זוהרת' } }
  o.clk = (o.clk || 0) + dt; if (o.clk > 6) { o.clk = 0; S.time += 5; const cp = ov.querySelector('.cap'); if (cp) cp.textContent = `🗼 פריז · ${fmt(S.time)} · ₪${S.money.toLocaleString()}` }
  const g = o.walkers.filter(p => !p.userData.talk2).reduce((b, p) => { const d = p.position.distanceTo(me.position); return d < (b ? b.position.distanceTo(me.position) : 2.8) ? p : b }, null);
  if (g !== o.girl) { o.girl = g; const tb = $('#talkb'); if (tb) { tb.style.display = g ? '' : 'none'; if (g) tb.innerHTML = g.userData.woman ? '💬 לדבר איתה' : '💬 לדבר איתו' } }
  // people in the street recognise you – sometimes it's someone who wants to get to know you
  o.fanT -= dt; if (o.fanT <= 0) { o.fanT = 16 + Math.random() * 14; const w2 = Math.random() < .35 && o.walkers.filter(p => p.userData.woman && p.position.distanceTo(me.position) < 16)[0]; w2 ? talkGirl(w2, true) : streetFan() }
}
const PN = ['לוקה', 'תיאו', 'ז׳ול', 'הוגו', 'נתן', 'מקס', 'אדם', 'רפאל'];
function mkFriend(id) { if (String(id).startsWith('pal:')) return casual(+String(id).slice(4)); if (String(id).startsWith('girl:')) { const c = (S.contacts || []).find(x => x.n === String(id).slice(5)); return person(c ? c.look : { kind: 'woman' }) } return teammate(id) }
function callFriend() {
  const o = W.o; if (o.calling) return; const left = FRIENDS.filter(([id]) => !o.friends.some(f => f.userData.fid === id)); if ((!left.length || o.friends.length >= 2) && !(S.contacts || []).length) return pop('יש לך כבר חבורה 😎', '#fff'); o.calling = 1;
  o.mode = 'busy'; input.x = input.y = 0; idle(o.me); play(o.me, 'phone', .2);
  const dates = (S.contacts || []).filter(c => !c.pal).map(c => ({ t: `💕 ${c.n}`, girl: c }));
  const pals = (S.contacts || []).filter(c => c.pal && !o.friends.some(f => f.userData.fid === 'pal:' + c.pal)).map(c => ({ t: `📞 ${c.n} (מפריז)`, id: 'pal:' + c.pal, n: c.n }));
  choice([...left.map(([id, n]) => ({ t: `📞 ${n}`, id, n })), ...pals, ...dates], 'למי להתקשר?', ch => {
    if (ch.girl) { const c = ch.girl; say(`״היי ${c.n}! רוצה לצאת לארוחה בביסטרו?״`); tone(880, .1); setTimeout(() => tone(880, .1), 400); return setTimeout(() => { o.calling = 0; play(o.me, 'idle', .3); if (S.money < 350) { say(`״בשמחה!״ – ${c.n}`); pop('אבל אין לך ₪350 לביסטרו 💸', '#ff6b6b'); return parisUI() } say(`״בשמחה! נפגש שם בעוד חצי שעה 😊״ – ${c.n}`); addTime(30); setTimeout(() => dateDinner(c), 900) }, 1500) }
    if (o.friends.length >= 2) { o.calling = 0; play(o.me, 'idle', .3); pop('יש לך כבר חבורה 😎', '#fff'); return parisUI() }
    say(`״${ch.n}! אני בפריז, בוא נצא!״`); tone(880, .1); setTimeout(() => tone(880, .1), 400);
    setTimeout(() => { say(`״אני בא! עוד דקה אצלך 🏃״ – ${ch.n}`); const f = mkFriend(ch.id); f.userData.fid = ch.id; f.userData.name2 = ch.n; const me = o.me; f.position.set(me.position.x + (Math.random() < .5 ? -14 : 14), me.position.y, me.position.z + 6); if (!o.walkable(f.position.x, f.position.z)) f.position.set(me.position.x, me.position.y, me.position.z + 14); W.s.add(f); runA(f, 1.1); o.friends.push(f); o.calling = 0; play(o.me, 'idle', .3); setTimeout(() => { if (W.o === o) { onceAt(f, 'happyG', 0, 'idle'); pop(`${ch.n} הצטרף אליך! 🤝`, '#7cff7c'); mod('morale', 3) } }, 2500); parisUI() }, 1300);
  });
}
function streetFan() {
  const o = W.o, me = o.me; if (o.mode !== 'walk') return; const p = o.walkers.reduce((b, w2) => { const d = w2.position.distanceTo(me.position); return d < (b ? b.position.distanceTo(me.position) : 14) ? w2 : b }, null); if (!p) return;
  o.mode = 'busy'; input.x = input.y = 0; idle(me); p.userData.talk2 = 1; p.position.set(me.position.x + 1, me.position.y, me.position.z + .6); if (!o.walkable(p.position.x, p.position.z)) p.position.set(me.position.x - 1, me.position.y, me.position.z + .6); p.rotation.y = Math.atan2(me.position.x - p.position.x, me.position.z - p.position.z); me.rotation.y = Math.atan2(p.position.x - me.position.x, p.position.z - me.position.z); idle(p); onceAt(p, 'happyG', 0, 'idle');
  const ask = rnd([['״Excusez-moi! אתה השחקן מהטלוויזיה?! אפשר סלפי?״', 'selfie'], ['״וואו! אפשר חתימה על הכובע שלי?״', 'sign'], ['״יש לך דקה? הבן שלי מעריץ אותך!״', 'sign']]);
  say(ask[0], p);
  const back = () => { p.userData.talk2 = 0; walkA(p); parisUI() };
  btns([{ t: ask[1] === 'selfie' ? '🤳 בטח, סלפי!' : '✍️ בשמחה!', c: 'go', f: () => { if (ask[1] === 'selfie') { onceAt(me, 'cocky', 0, 'idle'); setTimeout(() => { shutter(); flashFx(); mod('fans', 2); pop('📸 הסלפי כבר באינסטגרם!', '#fff'); setTimeout(back, 900) }, 600) } else autograph(ok => { mod('fans', ok ? 3 : 1); onceAt(p, 'jump', 0, 'idle'); back() }, 'poster') } },
    { t: '🙏 סליחה, ממהר', f: () => { mod('fans', -1); onceAt(p, 'sigh', 0, 'idle'); setTimeout(back, 500) } }], '');
}
function flashFx() { const d = document.createElement('div'); d.style.cssText = 'position:absolute;inset:0;background:#fff;opacity:.9;transition:opacity .4s;pointer-events:none;z-index:9'; document.getElementById('scene').appendChild(d); requestAnimationFrame(() => d.style.opacity = 0); setTimeout(() => d.remove(), 500) }
function parisStation(k) {
  if (W.o.veh) dismount();
  if (k.startsWith('a:')) return attraction(k.slice(2));
  const o = W.o, me = o.me, fr = o.friends; o.mode = 'busy'; input.x = input.y = 0; idle(me);
  const done = (mins) => { addTime(mins); parisUI() };
  const sitAt = (x, z, ry) => { me.userData.sit = true; me.position.set(x, WD.sitY(.47), z); me.rotation.y = ry; play(me, 'sitIdle', .2); fr.forEach((f, i) => { f.userData.sit = true; f.position.set(x + (i ? -1.1 : 1.1) * Math.cos(ry), WD.sitY(.47), z - (i ? -1.1 : 1.1) * Math.sin(ry)); f.rotation.y = ry + (i ? -1 : 1) * PI / 2 + PI; play(f, 'sitIdle', .2) }) };
  const standUp = () => { [me, ...fr].forEach(p => { p.userData.sit = false; p.position.y = o.groundY ? o.groundY(p.position.x, p.position.z) : 0; idle(p) }) };
  if (k === 'home') { setMood('home'); overlay('<div class="cap">🚇 נוסע הביתה במטרו...</div>'); return cont('הביתה 🏠', () => { S.time = Math.max(S.time, 18 * 60); evening() }) }
  if (k === 'bistro') {
    if (S.money < 350) { pop('אין מספיק כסף לביסטרו (₪350) 💸', '#ff6b6b'); return parisUI() }
    const SB = o.st.bistro; sitAt(SB.seat.x, SB.seat.z, SB.seat.ry); me.position.y += o.groundY(SB.seat.x, SB.seat.z); const camB0 = o.camF; o.camF = (dt) => { W.c.position.lerp(new THREE.Vector3(...SB.cam), Math.min(1, dt * 3)); W.c.lookAt(SB.tab[0], SB.tab[1] + 1, SB.tab[2]) }; overlay(`<div class="cap">🍷 Le Petit Bistro${fr.length ? ' – עם ' + fr.map(f => f.userData.name2).join(' ו') : ''}</div>`);
    say('״Bonjour! מה תרצה להזמין?״ – המלצר');
    return foodPick(shuffle(FOODS.dinner).slice(0, 3), 1, sel => eatScene(me, sel[0].e, 3, '🍽️ בתיאבון! הקש לכל ביס', () => { fx(sel[0].fx); mod('money', -350); fr.forEach(f => talk(f, 2)); if (fr.length) { mod('team', 2 * fr.length); say(`״איזה ערב!״ – ${fr[0].userData.name2}`) } standUp(); cont('המשך לטייל ←', () => { o.camF = camB0; done(70) }) }));
  }
  if (k === 'cafe') {
    const SC = o.st.cafe; sitAt(SC.seat.x, SC.seat.z, SC.seat.ry); me.position.y += o.groundY(SC.seat.x, SC.seat.z); const camB1 = o.camF; o.camF = (dt) => { W.c.position.lerp(new THREE.Vector3(...SC.cam), Math.min(1, dt * 3)); W.c.lookAt(SC.tab[0], SC.tab[1] + 1, SC.tab[2]) }; overlay('<div class="cap">☕ Café Lumière</div>');
    return eatScene(me, '☕', 2, '☕ אספרסו צרפתי – לגימה', () => eatScene(me, '🥐', 3, '🥐 קרואסון חמאה – הקש לכל ביס', () => { mod('energy', 8); mod('money', -60); mod('morale', 2); standUp(); cont('המשך לטייל ←', () => { o.camF = camB1; done(35) }) }));
  }
  if (k === 'bakery') { addTime(20); return bakery() }
  if (k === 'mall') { addTime(15); return mall() }
  if (k === 'eiffel') {
    const E0 = o.eiffel, ea = Math.atan2(E0.x - me.position.x, E0.z - me.position.z); me.rotation.y = ea + PI; overlay('<div class="cap">📸 מגדל אייפל</div>'); const camB = o.camF; o.camF = (dt) => { const bx = -Math.sin(ea), bz = -Math.cos(ea); W.c.position.lerp(new THREE.Vector3(me.position.x + bx * 7 + bz * .8, me.position.y + 1.1, me.position.z + bz * 7 - bx * .8), Math.min(1, dt * 3)); W.c.lookAt(E0.x, 10, E0.z) };
    fr.forEach((f, i) => { f.position.set(me.position.x + (i ? -1 : 1) * Math.cos(ea), me.position.y, me.position.z - (i ? -1 : 1) * Math.sin(ea)); f.rotation.y = me.rotation.y; idle(f) });
    return choice([{ t: '😎 פוזה מגניבה', c: 'cocky' }, { t: '🙌 קפיצה מול המגדל', c: 'jump' }, { t: '🕺 ריקוד', c: 'dance2' }], 'איזו תמונה?', ch => { onceAt(me, ch.c, 0, 'idle'); fr.forEach(f => onceAt(f, ch.c === 'dance2' ? 'dance' : ch.c, 0, 'idle')); setTimeout(() => { shutter(); flashFx(); mod('fans', 3); mod('morale', 3); pop('📸 התמונה עלתה – 50K לייקים!', '#fff'); setTimeout(() => { o.camF = camB; cont('המשך לטייל ←', () => done(25)) }, 900) }, 900) });
  }
  if (k === 'party') {
    setMood('party'); const P = o.party, pc = P.center, sx = Math.sin(P.ry), sz = Math.cos(P.ry); me.position.set(pc.x + sx * .5, pc.y, pc.z + sz * .5); me.rotation.y = P.ry + PI; fr.forEach((f, i) => { f.position.set(pc.x + sx * .2 + sz * (i ? -1.4 : 1.4), pc.y, pc.z + sz * .2 - sx * (i ? -1.4 : 1.4)); f.rotation.y = P.ry + PI; play(f, i ? 'rumba' : 'dance', .2) });
    const camB = o.camF; o.camF = (dt, t) => { W.c.position.set(pc.x + Math.sin(t * .3) * 6, pc.y + 2.6, pc.z + Math.cos(t * .3) * 6); W.c.lookAt(pc.x, pc.y + 1.2, pc.z) };
    overlay('<div class="cap">🎉 מסיבה בפארק מול האייפל!</div>');
    const moves = ['dance', 'rumba', 'dance2', 'breakdance', 'cartwheel', 'dance'];
    return beatGame('רקוד בקצב! לחץ כשהעיגול ירוק', 8, h => play(me, moves[h % moves.length], .2)).then(hits => {
      play(me, 'idle', .3); mod('morale', 3 + Math.floor(hits / 2)); mod('energy', -12); mod('fans', hits >= 6 ? 3 : 1); if (S.day >= 5) { mod('coach', -3); pop('המאמן לא אוהב מסיבות לפני משחק 😬', '#ffcc33') }
      say(hits >= 6 ? 'כל הפארק מריע לך! 🔥' : 'ערב כיפי בפריז 🎶'); o.camF = camB; setMood('calm'); cont('המשך לטייל ←', () => done(90));
    });
  }
}
/* ================= meeting someone in Paris: talk, get her number, date, invite home ================= */
const GN = ['אמלי', 'קלואה', 'ליה', 'נואמי', 'סופי', 'ז׳ולייט', 'מאנון', 'קמיי'];
function hugPose(a, b, on) { [a, b].forEach((p, i) => { const u = p.userData; if (!on) { u.post = u.postHug0; u.postHug0 = undefined; return } u.postHug0 = u.post; const op = u.post; u.post = (dt, T) => { op && op(dt, T); bend(p, { LeftArm: [0, 0, .8], RightArm: [0, 0, -.8], LeftForeArm: [0, 0, 1.4], RightForeArm: [0, 0, -1.4] }) } }) }
function hug(me, her, then) {
  const d = new THREE.Vector3().subVectors(her.position, me.position); d.y = 0; d.normalize(); her.position.copy(me.position).addScaledVector(d, .38); her.position.y = me.position.y;
  me.rotation.y = Math.atan2(d.x, d.z); her.rotation.y = me.rotation.y + PI; idle(me); idle(her); hugPose(me, her, true); tone(660, .12, 'sine', .05); setTimeout(() => tone(880, .18, 'sine', .05), 150);
  pop('🤗 חיבוק', '#ff9bd2'); setTimeout(() => { hugPose(me, her, false); her.position.addScaledVector(d, .5); onceAt(her, 'happyG', 0, 'idle'); then && then() }, 1800);
}
function contactOf(p) { const u = p.userData; u.gn = u.gn || rnd(GN.filter(n => !(S.contacts || []).some(c => c.n === n))) || rnd(GN); return { n: u.gn, look: u.look } }
function saveContact(c) { S.contacts = S.contacts || []; if (!S.contacts.some(x => x.n === c.n)) S.contacts.push({ n: c.n, look: c.look }); saveG(); tone(1100, .06); setTimeout(() => tone(1400, .08), 110); pop(`📱 ${c.n} נשמרה באנשי הקשר`, '#ff9bd2') }
function talkGuy(p) {
  const o = W.o, me = o.me; if (o.mode !== 'walk') return; o.mode = 'busy'; input.x = input.y = 0; idle(me);
  p.userData.talk2 = 1; idle(p); const u = p.userData; u.gn = u.gn || rnd(PN.filter(n => !(S.contacts || []).some(c => c.n === n))) || rnd(PN);
  const n = u.gn, pal = u.ci; let gotNum = (S.contacts || []).some(c => c.pal === pal);
  me.rotation.y = Math.atan2(p.position.x - me.position.x, p.position.z - me.position.z); p.rotation.y = me.rotation.y + PI;
  const camB = o.camF; let cf0 = 1; o.camF = (dt) => { const mid = me.position.clone().lerp(p.position, .5); const side = new THREE.Vector3(Math.cos(me.rotation.y), 0, -Math.sin(me.rotation.y)); W.c.position.lerp(mid.clone().addScaledVector(side, 3.2).add(new THREE.Vector3(0, 1.7, 0)), cf0 ? 1 : Math.min(1, dt * 3)); cf0 = 0; W.c.lookAt(mid.x, 1.45, mid.z) };
  overlay(`<div class="cap">💬 ${n}</div>`);
  const fan = S.fans > 30 && Math.random() < .6;
  const end = (txt) => { if (txt) say(txt, p); setTimeout(() => { u.talk2 = 0; walkA(p); o.camF = camB; parisUI() }, 900) };
  const menu = () => btns([
    gotNum ? { t: '🚶 ״בוא תצטרף אליי לטיול!״', c: 'gold', f: () => { if (o.friends.length >= 2) { say(`״יש לך כבר חבורה, אחי 😄 פעם אחרת!״ – ${n}`, p); return setTimeout(menu, 900) } W.s.remove(p); o.walkers.splice(o.walkers.indexOf(p), 1); const f = casual(pal); f.userData.fid = 'pal:' + pal; f.userData.name2 = n; f.position.copy(p.position); f.rotation.copy(p.rotation); W.s.add(f); o.friends.push(f); onceAt(f, 'happyG', 0, 'idle'); pop(`${n} הצטרף אליך! 🤝`, '#7cff7c'); mod('morale', 2); o.camF = camB; setTimeout(parisUI, 700) } }
      : { t: '📱 ״בוא נחליף מספרים״', c: 'gold', f: () => { play(me, 'phone', .2); play(p, 'phone', .2); setTimeout(() => { idle(me); idle(p); gotNum = true; S.contacts = S.contacts || []; S.contacts.push({ n, pal }); saveG(); tone(1100, .06); setTimeout(() => tone(1400, .08), 110); pop(`📱 ${n} נשמר באנשי הקשר`, '#7cff7c'); say(`״סגור! תתקשר כשאתה בפריז 🤙״ – ${n}`, p); menu() }, 1100) } },
    { t: '🤳 סלפי ביחד', f: () => { me.rotation.y = p.rotation.y = 0; onceAt(me, 'cocky', 0, 'idle'); onceAt(p, 'happyG', 0, 'idle'); setTimeout(() => { shutter(); flashFx(); mod('fans', 1); pop('📸 תמונה מגניבה!', '#fff'); setTimeout(menu, 600) }, 500) } },
    { t: '⚽ לדבר על כדורגל', f: () => { talk(me, 1.5); setTimeout(() => { talk(p, 1.5); say(rnd([`״ראיתי את המשחק האחרון שלך – איזה גול! 🔥״ – ${n}`, `״אני אוהד מגיל 5! מתי אתה בא לשחק פה?״ – ${n}`, `״החלוץ שלכם צריך ללמוד ממך 😂״ – ${n}`]), p); mod('morale', 1); setTimeout(menu, 1200) }, 1500) } },
    { t: '👋 להיפרד', f: () => { onceAt(me, 'happyG', 0, 'idle'); end(`״ביי! ${gotNum ? 'נדבר 🤙' : 'בהצלחה!'}״ – ${n}`) } }], gotNum ? `${n} באנשי הקשר שלך 📱` : '');
  if (fan) { onceAt(p, 'happyG', 0, 'idle'); say(`״וואו, אתה ${S.look.name}?! אני ${n}, אוהד שלך! 🤩״`, p) } else say(`״Salut! מה נשמע? אני ${n}״`, p);
  btns([{ t: '👋 ״היי, נעים מאוד!״', c: 'go', f: () => { talk(p, 1.2); say(`״נעים מאוד! מה אתה עושה בפריז?״ – ${n}`, p); setTimeout(menu, 1000) } },
    { t: '🗺️ ״מכיר מקום טוב לאכול פה?״', f: () => { talk(p, 1.5); say(`״הביסטרו בפינה – הכי טוב בעיר! 🍷״ – ${n}`, p); setTimeout(menu, 1200) } },
    { t: '🙏 ״סליחה, אני ממהר״', f: () => end(`״אין בעיה, יום טוב!״ – ${n}`) }], 'מה אומרים לו?');
}
function talkGirl(p, approached) {
  const o = W.o, me = o.me; if (o.mode !== 'walk' && !approached) return; o.mode = 'busy'; input.x = input.y = 0; idle(me);
  p.userData.talk2 = 1; idle(p); const c = contactOf(p); let chem = Math.random() * .6 + S.morale / 120 + S.fans / 160; let asked = false, gotNum = (S.contacts || []).some(x => x.n === c.n);
  if (approached) { p.position.set(me.position.x + .9, me.position.y, me.position.z + .5); if (!o.walkable(p.position.x, p.position.z)) p.position.set(me.position.x - .9, me.position.y, me.position.z + .5) }
  me.rotation.y = Math.atan2(p.position.x - me.position.x, p.position.z - me.position.z); p.rotation.y = me.rotation.y + PI;
  const camB = o.camF; let cf0 = 1; o.camF = (dt) => { const mid = me.position.clone().lerp(p.position, .5); const side = new THREE.Vector3(Math.cos(me.rotation.y), 0, -Math.sin(me.rotation.y)); W.c.position.lerp(mid.clone().addScaledVector(side, 3.2).add(new THREE.Vector3(0, 1.7, 0)), cf0 ? 1 : Math.min(1, dt * 3)); cf0 = 0; W.c.lookAt(mid.x, 1.45, mid.z) };
  overlay(`<div class="cap">💬 ${c.n}</div>`);
  const end = (txt) => { if (txt) say(txt); setTimeout(() => { p.userData.talk2 = 0; walkA(p); o.camF = camB; parisUI() }, 900) };
  const react = (good, gTxt, bTxt) => { if (good) { onceAt(p, 'happyG', 0, 'idle'); say(`״${gTxt}״ – ${c.n}`, p) } else { onceAt(p, rnd(['sigh', 'no']), 0, 'idle'); say(`״${bTxt}״ – ${c.n}`, p) } };
  const menu = () => {
    if (!asked && !gotNum && chem > .9 && Math.random() < .5) { asked = true; say(`״רגע... אפשר את המספר שלך? 😊״ – ${c.n}`, p); onceAt(p, 'shift', 0, 'idle');
      return btns([{ t: '✅ כן, בטח!', c: 'go', f: () => { gotNum = true; chem += .4; play(me, 'phone', .2); setTimeout(() => { idle(me); saveContact(c); say(`״מעולה! אני אשלח לך הודעה 😉״ – ${c.n}`, p); menu() }, 900) } },
        { t: '🙏 לא, סליחה', f: () => { mod('morale', -1); react(false, '', 'אה... בסדר, יום טוב 😕'); end() } },
        { t: '🤗 לחבק אותה', f: () => hug(me, p, () => { chem += .5; gotNum = true; saveContact(c); say(`״חח חמוד! הנה המספר שלי 📱״ – ${c.n}`, p); menu() }) }], '') }
    const L = [];
    if (gotNum) L.push({ t: '🍽️ להזמין אותה עכשיו לביסטרו', c: 'gold', f: () => { if (S.money < 350) { pop('אין מספיק כסף לביסטרו (₪350)', '#ff6b6b'); return menu() } say(`״יאללה! אני רעבה 😄״ – ${c.n}`, p); p.visible = false; o.camF = camB; dateDinner(c) } });
    else L.push({ t: '📱 לבקש את המספר שלה', c: 'gold', f: () => { if (chem > .75) { gotNum = true; react(true, 'בטח! תרשום... 📱', ''); play(me, 'phone', .2); setTimeout(() => { idle(me); saveContact(c); menu() }, 1000) } else { chem -= .2; mod('morale', -1); react(false, '', 'אולי בפעם אחרת 😅'); setTimeout(menu, 900) } } });
    L.push({ t: '😂 לספר לה בדיחה', f: () => { const ok = Math.random() < .5 + chem * .3; chem += ok ? .3 : -.15; ok ? react(true, 'חחחח אתה מצחיק! 😂', '') : react(false, '', 'אממ... לא הבנתי 😐'); setTimeout(menu, 1000) } });
    L.push({ t: '🤗 לחבק אותה', f: () => { if (chem > 1.1) hug(me, p, () => { chem += .3; mod('morale', 3); say(`״אוו... חמוד 🥰״ – ${c.n}`, p); menu() }); else { chem -= .4; onceAt(p, 'no', 0, 'idle'); say(`״וואו, לאט לאט! 😳 רק הכרנו״ – ${c.n}`, p); setTimeout(menu, 1000) } } });
    L.push({ t: '👋 להיפרד', f: () => { onceAt(me, 'happyG', 0, 'idle'); end(`״ביי! ${gotNum ? 'נדבר 😊' : 'נעים להכיר'}״ – ${c.n}`) } });
    btns(L, gotNum ? `${c.n} באנשי הקשר שלך 💕` : '');
  };
  const opener = () => btns([
    { t: '👋 ״היי, אני ' + S.look.name + '. ואת?״', f: () => { chem += .2; react(chem > .5, `${c.n}. נעים מאוד 😊`, `${c.n}... היי`); setTimeout(menu, 1000) } },
    { t: '😎 ״פריז יפה, אבל את יותר״', f: () => { const ok = chem > .8; chem += ok ? .4 : -.3; react(ok, 'חח איזה משפט! אבל עבד 😄', 'וואו, מקורי... 🙄'); setTimeout(menu, 1000) } },
    { t: '⚽ ״רוצה כרטיס למשחק שלי?״', f: () => { chem += S.fans > 40 ? .5 : .1; react(S.fans > 40, 'אתה שחקן?! וואו, בטח! 🤩', 'אני לא כל כך בכדורגל... 😅'); setTimeout(menu, 1000) } }], 'מה אומרים לה?');
  if (approached) { onceAt(p, 'happyG', 0, 'idle'); say(`״סליחה... אתה השחקן מהטלוויזיה? 😊 אני ${c.n}״`, p); btns([{ t: '😊 ״כן, זה אני – נעים מאוד!״', c: 'go', f: () => { chem += .4; react(true, 'וואו, לא מאמינה שפגשתי אותך!', ''); setTimeout(menu, 1000) } }, { t: '😎 ״אולי... תלוי מי שואלת״', f: () => { chem += chem > .6 ? .3 : -.2; react(chem > .6, 'חח בטוח בעצמך, אה? 😏', 'אוקיי... 🙄'); setTimeout(menu, 1000) } }, { t: '🙏 ״סליחה, אני ממהר״', f: () => { mod('fans', -1); react(false, '', 'אה... בסדר'); end() } }], '') }
  else opener();
}
function dateDinner(c) {
  const o = W.o, me = o.me; o.mode = 'busy'; input.x = input.y = 0; o.friends.forEach(f => f.visible = false); setMood('home');
  const her = person(c.look); W.s.add(her);
  const SB = o.st.bistro, gy = o.groundY(SB.seat.x, SB.seat.z); me.userData.sit = true; me.position.set(SB.seat.x, gy + WD.sitY(.47), SB.seat.z); me.rotation.y = SB.seat.ry; play(me, 'sitIdle', .2);
  her.userData.sit = true; her.position.set(SB.seat2.x, gy + WD.sitY(.47), SB.seat2.z); her.rotation.y = SB.seat2.ry; play(her, 'sitIdle', .2);
  const camB = o.camF; o.camF = (dt) => { W.c.position.lerp(new THREE.Vector3(...SB.cam), Math.min(1, dt * 3)); W.c.lookAt(SB.tab[0], SB.tab[1] + 1, SB.tab[2]) };
  overlay(`<div class="cap">🍷 דייט ב-Le Petit Bistro עם ${c.n}</div>`); let chem = .8 + S.morale / 150; if (S.flowers) { S.flowers--; saveG(); chem += .4; setTimeout(() => { pop('💐 נתת לה פרחים – היא מחייכת', '#ff9bd2'); onceAt(her, 'happyG', 0, 'sitIdle') }, 600) }
  const Q = [[`״אז... איך זה להיות שחקן כדורגל?״`, [['😊 ״זה חלום – אבל גם המון עבודה״', .4], ['😎 ״אני הכי טוב בליגה, ברור״', -.2], ['❓ ״עזבי כדורגל – ספרי לי עלייך״', .5]]],
    [`״מה אתה הכי אוהב לעשות כשאין אימון?״`, [['🎮 ״משחקים עם החבר׳ה״', .1], ['🗼 ״לטייל בעיר, כמו היום״', .4], ['😴 ״לישון 14 שעות״', .2]]],
    [`״היית חוזר לפריז?״`, [['💕 ״אם את פה – בטח״', .5], ['🤷 ״תלוי בחוזה...״', -.1], ['🥐 ״בשביל הקרואסונים? תמיד״', .3]]]];
  let qi = 0;
  const ask = () => { if (qi >= Q.length) return food(); const [q, A] = Q[qi++]; talk(her, 2); say(`${q} – ${c.n}`, her); btns(A.map(([t, v]) => ({ t, f: () => { chem += v; talk(me, 1.6); setTimeout(() => { if (v > .25) { onceAt(her, 'happyG', 0, 'sitIdle'); pop('💕', '#ff9bd2') } else if (v < 0) { onceAt(her, 'sigh', 0, 'sitIdle'); pop('😬', '#ffcc33') } ask() }, 1200) } })), 'מה עונים?') };
  const food = () => { say(`״Bonjour! מה תזמינו?״ – המלצר`); foodPick(shuffle(FOODS.dinner).slice(0, 3), 1, sel => eatScene(me, sel[0].e, 3, '🍽️ בתיאבון! הקש לכל ביס', () => { fx(sel[0].fx); mod('money', -350); mod('morale', 3); addTime(80); after() })) };
  const after = () => {
    const stand = () => { [me, her].forEach(p => { p.userData.sit = false; p.position.y = 0; idle(p) }); const ox = SB.out[0], oz = SB.out[1], tx = -SB.n[1], tz = SB.n[0]; me.position.set(ox - tx * .4, o.groundY(ox, oz), oz - tz * .4); her.position.set(ox + tx * .4, o.groundY(ox, oz), oz + tz * .4); me.rotation.y = Math.atan2(tx, tz); her.rotation.y = Math.atan2(-tx, -tz) };
    const bye = (t) => { stand(); say(t); setTimeout(() => { W.s.remove(her); o.friends.forEach(f => f.visible = true); o.camF = camB; cont('המשך לטייל ←', parisUI) }, 1200) };
    if (chem < 1.2) { onceAt(her, 'sigh', 0, 'sitIdle'); return btns([{ t: '👋 להיפרד', c: 'go', f: () => bye(`״היה נחמד... ביי ${S.look.name}״ – ${c.n}`) }], 'נראה שלא כל כך היה קליק 😅') }
    const herFirst = Math.random() < .45;
    if (herFirst) { onceAt(her, 'happyG', 0, 'sitIdle'); say(`״היה לי ערב מושלם... רוצה לבוא אליי לקפה? ☕״ – ${c.n}`, her);
      return btns([{ t: '☕ ״כן, בשמחה!״', c: 'go', f: () => { stand(); atHers(c) } }, { t: '🙏 ״לא, סליחה – יש לי אימון מחר״', f: () => { mod('coach', 1); bye(`״אוקיי, ספורטאי רציני 😄 נדבר!״ – ${c.n}`) } }, { t: '🤗 לחבק אותה ולהיפרד', f: () => { stand(); hug(me, her, () => { mod('morale', 3); bye(`״לילה טוב 🥰״ – ${c.n}`) }) } }], '') }
    btns([{ t: '🏠 להזמין אותה אליי לסרט', c: 'gold', f: () => { stand(); say(`״סרט? יאללה! 🎬״ – ${c.n}`, her); setTimeout(() => atMine(c), 900) } }, { t: '🤗 לחבק אותה ולהיפרד', f: () => { stand(); hug(me, her, () => { mod('morale', 3); bye(`״לילה טוב 🥰 תתקשר!״ – ${c.n}`) }) } }, { t: '👋 להיפרד', f: () => bye(`״תודה על הערב 😊״ – ${c.n}`) }], 'הערב היה מעולה 💕 מה עכשיו?');
  };
  ask();
}
function atMine(c) {
  setMood('night'); S.time = Math.max(S.time, 21 * 60); hud(); WD.wHome(lkOut(), true, S.own); const o = W.o, me = o.me;
  const her = person(c.look); her.userData.sit = true; her.position.set(.05, WD.sitY(.575), -.15); her.rotation.y = -.5; W.s.add(her); play(her, 'sitIdle', .2);
  overlay(`<div class="cap">🎬 ערב סרט בבית עם ${c.n}</div>`); say(`״איזה בית יפה! מה רואים? 🍿״ – ${c.n}`, her);
  choice([{ t: '😂 קומדיה' }, { t: '😱 סרט אימה' }, { t: '💕 סרט רומנטי' }], 'איזה סרט?', ch => { pop(`🎬 ${ch.t}`, '#fff'); eatScene(me, '🍿', 3, '🍿 פופקורן – הקש לכל חופן', () => {
    onceAt(her, 'happyG', 0, 'sitIdle'); mod('morale', 5); say(`״היה ערב מושלם... תודה ${S.look.name} 🥰״ – ${c.n}`, her);
    btns([{ t: '🤗 חיבוק לילה טוב', c: 'go', f: () => { [me, her].forEach(p => { p.userData.sit = false; p.position.y = 0 }); me.position.set(1.2, 0, .6); her.position.set(.4, 0, .6); hug(me, her, () => { her.visible = false; overlay(`<div class="cap">🚕 ${c.n} נסעה הביתה</div>`); cont('לישון 😴', () => night(30)) }) } }, { t: '🚕 להזמין לה מונית', f: () => { her.visible = false; mod('morale', 2); cont('לישון 😴', () => night(30)) } }], '');
  }) });
}
function atHers(c) {
  setMood('night'); S.time = Math.max(S.time, 21 * 60); hud(); WD.wSet('living', lkOut(), {}); const o = W.o, me = o.me;
  const her = person(c.look); her.userData.sit = true; her.position.set(-.5, WD.sitY(.5), -2.25); her.rotation.y = 0; W.s.add(her); play(her, 'sitIdle', .2);
  const base = W.u; W.u = (dt, t) => { base && base(dt, t); W.c.position.set(.7, 2, 1.9); W.c.lookAt(-.85, .8, -2.25) };
  overlay(`<div class="cap">☕ אצל ${c.n} בדירה</div>`); say(`״תרגיש בבית! הקפה הכי טוב בפריז ☕״ – ${c.n}`, her);
  eatScene(me, '☕', 2, '☕ קפה – לגימה', () => { talk(her, 2.5); say(`״אז מתי המשחק הבא שלך? אני רוצה לבוא לראות!״ – ${c.n}`, her);
    btns([{ t: '🎟️ ״אשאיר לך כרטיס VIP!״', c: 'go', f: () => { mod('fans', 2); mod('morale', 4); fin() } }, { t: '🤗 לחבק אותה', f: () => { [me, her].forEach(p => { p.userData.sit = false; p.position.y = 0 }); me.position.set(-1.2, 0, -1.4); her.position.set(-.5, 0, -1.4); hug(me, her, () => { mod('morale', 4); fin() }) } }], '') });
  const fin = () => { overlay(`<div class="cap">🚇 חוזר הביתה מאוחר...</div>`); cont('הביתה לישון 😴', () => night(26)) };
}
/* ================= Paris open world: vehicles, attractions, chases, dares ================= */
function owBack(mins, msg) { const o = W.o; cont(msg || 'המשך לטייל ←', () => { o.camF = o.camW || o.camF; o.camW = null; me0().visible = true; addTime(mins || 15); parisUI() }) }
const me0 = () => W.o.me;
function owFocus(s, d = 4.2, h = 1.9) { const o = W.o; o.camW = o.camW || o.camF; const sx = s.x, sz = s.z, nx = s.n[0], nz = s.n[1]; o.camF = dt => { W.c.position.lerp(new THREE.Vector3(sx + nx * d - nz * 1.2, o.groundY(sx, sz) + h, sz + nz * d + nx * 1.2), Math.min(1, dt * 3)); W.c.lookAt(sx - nx * 1.2, o.groundY(sx, sz) + 1.2, sz - nz * 1.2) } }
function owPay(n) { if (S.money < n) { pop(`אין מספיק כסף (₪${n}) 💸`, '#ff6b6b'); parisUI(); return false } mod('money', -n); return true }
function owCrowd(s, n, clip) { const o = W.o; const ps = o.walkers.filter(p => !p.userData.talk2).sort((a, b) => a.position.distanceTo(o.me.position) - b.position.distanceTo(o.me.position)).slice(0, n); ps.forEach((p, i) => { p.userData.hold = 1; const a = (i / n - .5) * 2.2; const x = o.me.position.x + s.n[0] * 2.6 + Math.cos(a) * 1.5 * s.n[1], z = o.me.position.z + s.n[1] * 2.6 - Math.sin(a) * 1.5 * s.n[0]; p.position.set(x + (Math.random() - .5), o.groundY(x, z), z + (Math.random() - .5)); p.rotation.y = Math.atan2(o.me.position.x - p.position.x, o.me.position.z - p.position.z); play(p, clip || 'idle', .2) }); return () => ps.forEach(p => { p.userData.hold = 0; walkA(p) }) }
function attraction(k) {
  const o = W.o, me = o.me, s = o.st['a:' + k]; o.mode = 'busy'; input.x = input.y = 0; idle(me);
  me.rotation.y = Math.atan2(-s.n[0], -s.n[1]); owFocus(s);
  const name = s.txt;
  overlay(`<div class="cap">${name}</div>`);
  const A = {
    paint: () => { if (!owPay(120)) return; me.rotation.y += PI; say('״Monsieur, ne bougez pas! אל תזוז...״ – הצייר'); holdGame('תחזיק פוזה בלי לזוז!', 3500).then(ok => { const sp = WD.emojiSprite('🖼️', 1.2); sp.position.set(s.x - s.n[0] * 1.2, o.groundY(s.x, s.z) + 1.6, s.z - s.n[1] * 1.2); W.s.add(sp); mod('morale', ok ? 4 : 2); pop(ok ? '🖼️ פורטרט מושלם!' : '🖼️ יצא קצת מטושטש 😅', '#fff'); owBack(40) }) },
    busker: () => { say('🎻 ״Une petite danse?״ – הנגן מזמין אותך לרקוד'); const rel = owCrowd(s, 5, 'idle'); const mv = ['dance', 'rumba', 'dance2', 'breakdance']; beatGame('רקוד בקצב של הכינור!', 6, h => play(me, mv[h % 4], .2)).then(h => { play(me, 'idle', .3); rel(); mod('fans', h >= 4 ? 3 : 1); mod('morale', 2); mod('money', -10); pop(h >= 4 ? '👏 כל הרחוב מוחא כפיים!' : 'נחמד 🎶', '#fff'); owBack(20) }) },
    crepe: () => { if (!owPay(25)) return; say('״Une crêpe au Nutella? Voilà!״'); eatScene(me, '🥞', 3, '🥞 קרפ נוטלה – הקש לכל ביס', () => { mod('energy', 6); mod('morale', 2); owBack(15) }) },
    flowers: () => { if (!owPay(40)) return; S.flowers = (S.flowers || 0) + 1; saveG(); const sp = WD.emojiSprite('💐', .5); me.add(sp); sp.position.set(.2, 1.2, .35); setTimeout(() => me.remove(sp), 3000); pop('💐 זר פרחים – יעזור בדייט הבא!', '#ff9bd2'); owBack(10) },
    kidsball: () => { say('🧒 ״Hé! תשחק איתנו?! תבעט לשער!״'); const kids = []; for (let i = 0; i < 3; i++) { const c = casual(i * 3 + 2); c.scale.setScalar(.72); const x = s.x - s.n[0] * .4 + (i - 1) * 1.2 * s.n[1], z = s.z - s.n[1] * .4 - (i - 1) * 1.2 * s.n[0]; c.position.set(x, o.groundY(x, z), z); c.rotation.y = Math.atan2(me.position.x - x, me.position.z - z); W.s.add(c); kids.push(c) } tapGame('⚽ בעט! הקש מהר', 12, 6).then(ok => { onceAt(me, 'kick', 0, 'idle'); kids.forEach(c => onceAt(c, ok ? 'jump' : 'sigh', 0, 'idle')); mod('fans', 2); mod('morale', 3); pop(ok ? '⚽ גוווול! הילדים בהלם' : 'הילדים ניצחו אותך 😂', '#fff'); setTimeout(() => { kids.forEach(c => W.s.remove(c)) }, 2500); owBack(25) }) },
    hoop: () => { let sc = 0; beatGame('🏀 זרוק לסל – לחץ כשהעיגול ירוק', 5, () => { sc++; onceAt(me, 'jump', 0, 'idle'); pop('🏀 סל!', '#ffb347') }).then(h => { mod('morale', h >= 3 ? 3 : 1); mod('fitness', 1); pop(`${h}/5 קליעות`, '#fff'); owBack(20) }) },
    carousel: () => { if (!owPay(15)) return; const c = s.g.children.find(x => x.isGroup); const cx = s.g.position.x, cz = s.g.position.z; me.userData.sit = true; play(me, 'sitIdle', .2); const t0 = performance.now(); o.camF = dt => { W.c.position.lerp(new THREE.Vector3(cx + s.n[0] * 7, o.groundY(cx, cz) + 3.2, cz + s.n[1] * 7), Math.min(1, dt * 2)); W.c.lookAt(cx, 1.6, cz) }; const spin = () => { const t = (performance.now() - t0) / 1000; const a = t * .9; me.position.set(cx + Math.cos(a) * 1.6, o.groundY(cx, cz) + .5 + Math.sin(t * 3) * .15, cz + Math.sin(a) * 1.6); me.rotation.y = -a; if (t < 6) requestAnimationFrame(spin); else { me.userData.sit = false; me.position.set(s.out[0], o.groundY(s.out[0], s.out[1]), s.out[1]); idle(me); mod('morale', 3); pop('🎠 וויייי!', '#ffd54f'); owBack(15) } }; spin() },
    books: () => { if (!owPay(30)) return; const b = rnd(['ספר על היסטוריה של פריז', 'ביוגרפיה של זידאן', 'ספר טקטיקה של כדורגל', 'קומיקס צרפתי ישן']); pop(`📚 קנית: ${b}`, '#fff'); mod('morale', 2); if (/טקטיקה/.test(b)) mod('form', 2); owBack(15) },
    cruise: () => { if (!owPay(80)) return; overlay('<div class="cap">🚤 שייט על הסן – גשרים, נוף והאייפל מהמים</div>'); const t0 = performance.now(); o.camF = dt => { const t = (performance.now() - t0) / 1000; W.c.position.set(s.x + Math.cos(t * .15) * 60, 12, s.z + Math.sin(t * .15) * 60); W.c.lookAt(o.eiffel.x, 20, o.eiffel.z) }; setMood('calm'); say('״Bienvenue à bord! מימין – מגדל אייפל...״ – המדריך'); setTimeout(() => { mod('morale', 5); mod('energy', 3); pop('🚤 שעה של שקט על המים', '#fff'); owBack(60) }, 5000) },
    mime: () => { const m = casual(9); m.position.set(s.x - s.n[0] * 1.2, o.groundY(s.x, s.z), s.z - s.n[1] * 1.2); m.rotation.y = Math.atan2(s.n[0], s.n[1]); W.s.add(m); let i = 0; const seq = ['think', 'shift', 'dismiss', 'happyG']; const go2 = () => { onceAt(m, seq[i % 4], 0, 'idle'); if (++i < 5) setTimeout(go2, 1200) }; go2(); say('🎭 הפנטומימאי "נלכד בקופסה בלתי נראית"...'); setTimeout(() => btns([{ t: '💶 לתת טיפ ₪10', c: 'go', f: () => { mod('money', -10); mod('morale', 2); onceAt(m, 'happyG', 0, 'idle'); pop('🎭 הוא משתחווה לך', '#fff'); setTimeout(() => W.s.remove(m), 2000); owBack(15) } }, { t: '🙃 לחקות אותו', f: () => { onceAt(me, 'think', 0, 'idle'); mod('fans', 2); pop('😂 הקהל צוחק – אתה כוכב!', '#fff'); setTimeout(() => W.s.remove(m), 2000); owBack(15) } }], ''), 5200) },
    shoot: () => { if (!owPay(20)) return; tapGame('🎯 קלע במטרות! הקש מהר', 14, 6).then(ok => { if (ok) { const sp = WD.emojiSprite('🧸', .7); me.add(sp); sp.position.set(.3, 1.1, .3); setTimeout(() => me.remove(sp), 4000); pop('🧸 זכית בדובי ענק!', '#ffd54f'); mod('morale', 3) } else pop('כמעט! 😅', '#fff'); owBack(15) }) },
    booth: () => { if (!owPay(10)) return; let n = 0; const poses = ['cocky', 'happyG', 'jump', 'think']; const fl = () => { onceAt(me, poses[n], 0, 'idle'); setTimeout(() => { shutter(); flashFx() }, 500); if (++n < 4) setTimeout(fl, 1100); else setTimeout(() => { mod('fans', 1); mod('morale', 2); pop('📸 4 תמונות – אחת עלתה לסטורי', '#fff'); owBack(10) }, 900) }; fl() },
    barber: () => { const H = [['שחור', HAIRC[0]], ['חום', HAIRC[1]], ['בלונדיני', HAIRC[2]], ['ג׳ינג׳י', HAIRC[3]]]; btns([...H.map(([n2, c]) => ({ t: `💇 ${n2} · ₪90`, f: () => { if (!owPay(90)) return; S.look.hair = c; saveG(); const nm = person(lkOut()); nm.position.copy(me.position); nm.rotation.y = me.rotation.y; W.s.remove(me); W.s.add(nm); o.me = nm; onceAt(nm, 'cocky', 0, 'idle'); mod('morale', 3); pop('💈 לוק חדש!', '#fff'); owBack(30) } })), { t: '↩ לא עכשיו', c: 'go', f: () => owBack(2) }], 'איזה צבע שיער?') },
    yoga: () => { me.userData.sit = true; play(me, 'sitIdle', .2); holdGame('🧘 נשימה עמוקה... החזק', 3000).then(() => holdGame('🧘 ועוד פעם...', 3000)).then(() => { me.userData.sit = false; idle(me); mod('energy', 8); mod('fitness', 1); mod('morale', 2); owBack(30) }) },
    icecream: () => { if (!owPay(20)) return; eatScene(me, '🍦', 3, '🍦 גלידה – הקש לכל ליקוק', () => { mod('morale', 3); owBack(10) }) },
    skate: () => { const mv = ['jump', 'cartwheel', 'breakdance', 'jump', 'kipup', 'cartwheel']; const rel = owCrowd(s, 4, 'idle'); beatGame('🛹 טריקים! לחץ בקצב', 6, h => play(me, mv[h % mv.length], .2)).then(h => { play(me, 'idle', .3); rel(); mod('fans', h >= 4 ? 3 : 1); if (h < 2) { mod('fitness', -1); pop('🤕 נפלת מהסקייט...', '#ffcc33') } else pop('🛹 טריק מטורף!', '#fff'); owBack(20) }) },
    lotto: () => { if (!owPay(20)) return; slideGame('🎟️ גרד את הכרטיס', 'גרד ←').then(() => { const r = Math.random(); const w2 = r < .01 ? 5000 : r < .1 ? 200 : r < .4 ? 50 : 0; if (w2) { mod('money', w2); win(); pop(`🎉 זכית ב-₪${w2}!`, '#7cff7c') } else pop('😕 לא זכית הפעם', '#fff'); owBack(5) }) },
    arcade: () => { if (!owPay(15)) return; tapGame('🕹️ PAC-RUN – הקש כמה שיותר!', 18, 7).then(ok => { mod('morale', ok ? 4 : 2); pop(ok ? '🏆 שיא חדש במכונה!' : 'Game Over 👾', '#fff'); owBack(20) }) },
    souvenir: () => btns([{ t: '🗼 מחזיק מפתחות אייפל · ₪25', f: () => { if (!owPay(25)) return; mod('morale', 1); pop('🗼 מזכרת מפריז', '#fff'); owBack(10) } }, { t: '🧢 כומתה צרפתית · ₪60', f: () => { if (!owPay(60)) return; S.outfit = Object.assign({ shirt: 0xf2f2f2, pants: 0x3a5a8a }, S.outfit || {}, { cap: 0x1b1b1b }); saveG(); const nm = person(lkOut()); nm.position.copy(me.position); nm.rotation.y = me.rotation.y; W.s.remove(me); W.s.add(nm); o.me = nm; onceAt(nm, 'cocky', 0, 'idle'); pop('🧢 Très chic!', '#fff'); owBack(10) } }, { t: '↩ רק להסתכל', c: 'go', f: () => owBack(5) }], 'מה קונים?'),
    spa: () => { if (!owPay(150)) return; overlay('<div class="cap">💆 עיסוי שוודי – 50 דקות של שקט...</div>'); me.userData.sit = true; play(me, 'sitIdle', .2); setMood('calm'); setTimeout(() => { me.userData.sit = false; idle(me); mod('energy', 15); mod('fitness', 1); mod('morale', 3); owBack(50) }, 3500) },
    cards: () => cardGame(s),
    club: () => parisClub(),
    wish: () => choice([{ t: '🏆 לזכות באליפות' }, { t: '💕 למצוא אהבה' }, { t: '💪 לא להיפצע' }], '🪙 זורקים מטבע למזרקה... מה המשאלה?', ch => { onceAt(me, 'jump', 0, 'idle'); tone(1500, .1, 'sine', .05); setTimeout(() => tone(900, .2, 'sine', .04), 200); mod('money', -1); mod('morale', 2); if (/אליפות/.test(ch.t)) mod('form', 1); if (/להיפצע/.test(ch.t)) mod('fitness', 1); pop('✨ המשאלה נשלחה', '#fff'); owBack(5) }),
    fanmeet: () => { const rel = owCrowd(s, 5, 'phone'); say('✍️ תור של אוהדים מחכה לחתימה!'); autograph(ok => { rel(); mod('fans', ok ? 4 : 2); mod('energy', -3); pop('📣 האוהדים מאושרים', '#fff'); owBack(25) }, 'shirt') },
    gym: () => tapGame('🏋️ מתח! הקש מהר', 16, 7).then(ok => { onceAt(me, 'jump', 0, 'idle'); mod('fitness', ok ? 2 : 1); mod('energy', -6); pop(ok ? '💪 12 מתחים!' : '💪 6 מתחים', '#fff'); owBack(20) }),
    chess: () => { let sc = 0, r = 0; const round = () => { if (r++ >= 3) { mod('morale', sc >= 2 ? 3 : 1); mod('form', sc >= 2 ? 1 : 0); pop(sc >= 2 ? '♟️ מט! ניצחת את הזקן' : '♟️ הזקן ניצח... הוא אלוף השכונה', '#fff'); return owBack(30) } choice([{ t: '♞ פרש קדימה' }, { t: '♝ רץ באלכסון' }, { t: '♛ מלכה להתקפה' }], `♟️ מהלך ${r}/3`, () => { const okk = Math.random() < .55; if (okk) sc++; pop(okk ? '✔ מהלך חזק' : '✘ הוא ציפה לזה', okk ? '#7cff7c' : '#ffcc33'); onceAt(me, okk ? 'cocky' : 'think', 0, 'idle'); setTimeout(round, 900) }) }; round() }
  };
  (A[k] || (() => owBack(5)))();
}
function cardGame(s) {
  const o = W.o, me = o.me; const fr = o.friends.map(f => f.userData.name2); const who = fr.length ? fr.join(' ו') : 'שני פריזאים מהבית קפה';
  overlay(`<div class="cap">🃏 משחק קלפים עם ${who}</div>`); me.userData.sit = true; play(me, 'sitIdle', .2);
  btns([{ t: '💶 לשחק על ₪50', c: 'gold', f: () => playCards(50) }, { t: '🙂 סתם בשביל הכיף', f: () => playCards(0) }], 'גבוה או נמוך? נחש אם הקלף הבא גבוה יותר');
  function playCards(bet) { const V = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], SU = ['♠', '♥', '♦', '♣']; let cur = Math.random() * 13 | 0, r = 0, sc = 0;
    const show = () => { overlay(`<div class="cap">🃏 ${who} · סיבוב ${r + 1}/5 · ניקוד ${sc}</div><div style="position:absolute;top:30%;left:50%;transform:translateX(-50%);background:#fff;color:${'♥♦'.includes(SU[cur % 4]) ? '#c62828' : '#111'};font:900 64px Georgia;padding:18px 26px;border-radius:14px;box-shadow:0 8px 24px #0008">${V[cur]}${SU[cur % 4]}</div>`);
      btns([{ t: '⬆️ גבוה יותר', f: () => guess(1) }, { t: '⬇️ נמוך יותר', f: () => guess(-1) }], 'הקלף הבא יהיה...') };
    const guess = d => { let nx; do nx = Math.random() * 13 | 0; while (nx === cur); const ok = (nx - cur) * d > 0; if (ok) sc++; cur = nx; tone(ok ? 880 : 300, .12); pop(ok ? '✔ צדקת!' : '✘ טעית', ok ? '#7cff7c' : '#ff6b6b'); if (fr.length) o.friends.forEach(f => talk(f, 1.2)); if (++r < 5) setTimeout(show, 700); else setTimeout(end, 700) };
    const end = () => { me.userData.sit = false; idle(me); const won = sc >= 3; if (bet) mod('money', won ? bet : -bet); mod('morale', won ? 3 : 1); if (fr.length) mod('team', 2); pop(won ? `🏆 ניצחת ${sc}/5!` : `😅 ${sc}/5 – הם ניצחו`, '#fff'); owBack(40) };
    show() }
}
function parisClub() {
  const o = W.o; const keep = keepOf(o);
  const go = () => { WD.wSet('club', lkOut()); setMood('party'); const c = W.o; overlay('<div class="cap">🪩 Le Club · 23:30 · הבאס רועד</div>'); S.time = Math.max(S.time, 23 * 60 + 30); hud();
    const mv = ['dance', 'rumba', 'dance2', 'breakdance', 'cartwheel', 'dance'];
    beatGame('רקוד בקצב! לחץ כשהעיגול ירוק', 10, h => play(c.me, mv[h % mv.length], .2)).then(h => { play(c.me, 'idle', .3); mod('morale', 4 + (h >> 1)); mod('fans', h >= 7 ? 3 : 1); mod('energy', -18);
      overlay('<div class="cap">🕓 02:30 לפנות בוקר...</div>'); say('עוד שיר אחד... ועוד אחד... 🥱');
      btns([{ t: '🍹 עוד סיבוב! (03:30)', f: () => { mod('energy', -8); mod('morale', 2); S.hangover = 2; saveG(); cont('🚕 מונית הביתה', () => night(4)) } }, { t: '🚕 הביתה לישון', c: 'go', f: () => { S.hangover = 1; saveG(); night(10) } }], 'מאוחר מאוד... ומחר יש אימון');
    }) };
  if (S.time < 21 * 60) btns([{ t: '⏩ לחכות עד שייפתח (22:00)', c: 'go', f: () => { S.time = 22 * 60; hud(); go() } }, { t: '↩ אולי אחר כך', f: () => owBack(2) }], '🪩 המועדון נפתח רק ב-22:00'); else go();
}
/* vehicles */
function vehicleMenu() {
  const o = W.o; if (o.mode !== 'walk') return; o.mode = 'busy'; input.x = input.y = 0; idle(o.me);
  const L = [];
  if ((S.own && S.own.car) || (S.flags && S.flags.car)) L.push({ t: '🏎️ הרכב שלי', c: 'gold', f: () => mount('car', 0, true) });
  L.push({ t: '🛵 קטנוע להשכרה · ₪25', f: () => mount('scooter', 25) }, { t: '🚗 רכב שכור · ₪120', f: () => mount('car', 120) }, { t: '↩ ביטול', c: 'go', f: parisUI });
  btns(L, 'במה נוסעים? 🔑');
}
async function mount(kind, cost, own) {
  const o = W.o, me = o.me; if (cost && !owPay(cost)) return;
  let v;
  if (kind === 'scooter') { v = WD.scooterModel(rnd([0x1e88e5, 0xe53935, 0xfdd835, 0x43a047, 0xffffff])); v.userData.max = 15; v.userData.acc = 9; v.userData.r = .6 }
  else { const ms = await WD.parisCarsP(); const src = ms.length ? ms[(Math.random() * ms.length) | 0] : null; v = new THREE.Group(); if (src) { const c = src.clone(true); const bb = new THREE.Box3().setFromObject(src), sz = bb.getSize(new THREE.Vector3()); c.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); const inner = new THREE.Group(); inner.add(c); inner.scale.setScalar(4.2 / Math.max(sz.x, sz.z)); inner.rotation.y = sz.x > sz.z ? -PI / 2 : 0; const col = own ? 0xd62828 : rnd([0x1d4ed8, 0x2e7d32, 0x222222, 0xf5c400]); c.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color = new THREE.Color(col); m.castShadow = true } }); v.add(inner) } else v.add(WD.sportsCar(0xd62828)); v.userData.max = own ? 26 : 20; v.userData.acc = own ? 12 : 8; v.userData.r = 1.4 }
  v.position.set(me.position.x, 0, me.position.z); v.rotation.y = me.rotation.y; W.s.add(v);
  o.veh = { v, kind, speed: 0 }; o.friends.forEach(f => f.visible = false);
  if (kind === 'scooter') { me.userData.sit = true; play(me, 'sitIdle', .2) } else me.visible = false;
  tone(140, .4, 'sawtooth', .05); setTimeout(() => tone(200, .3, 'sawtooth', .04), 250);
  pop(kind === 'scooter' ? '🛵 Vroom! ג׳ויסטיק למעלה = גז' : '🚗 Vroom! ג׳ויסטיק למעלה = גז', '#fff'); parisUI();
}
function dismount() {
  const o = W.o, me = o.me, V = o.veh; if (!V) return; const v = V.v; const sx = Math.cos(v.rotation.y), sz = -Math.sin(v.rotation.y);
  let x = v.position.x + sx * 1.6, z = v.position.z + sz * 1.6; if (!o.walkable(x, z)) { x = v.position.x - sx * 1.6; z = v.position.z - sz * 1.6 }
  W.s.remove(v); o.veh = null; me.visible = true; me.userData.sit = false; me.position.set(x, o.groundY(x, z), z); idle(me);
  o.friends.forEach((f, i) => { f.visible = true; f.position.set(x + (i ? -1 : 1), me.position.y, z + 1) }); parisUI();
}
function driveTick(dt) {
  const o = W.o, me = o.me, V = o.veh, v = V.v, u = v.userData; const v0 = readMove();
  const thr = -v0.y, steer = v0.x;
  if (thr > .15) V.speed += u.acc * thr * dt; else if (thr < -.15) V.speed -= (V.speed > 0 ? 18 : 6) * -thr * dt; else V.speed *= Math.pow(.55, dt);
  V.speed = Math.max(-5, Math.min(u.max, V.speed));
  const tr = steer * dt * (V.kind === 'scooter' ? 2.4 : 1.8) * Math.min(1, Math.abs(V.speed) / 4) * Math.sign(V.speed || 1); v.rotation.y -= tr;
  const fx = Math.sin(v.rotation.y), fz = Math.cos(v.rotation.y); const p = { x: v.position.x + fx * V.speed * dt, z: v.position.z + fz * V.speed * dt }; const hit = WD.parisCollide(p, u.r);
  if (hit && Math.abs(V.speed) > 6) { tone(90, .25, 'square', .1); pop('💥 בום!', '#ffcc33'); V.speed *= -.25 } else if (hit) V.speed *= .5;
  v.position.set(p.x, 0, p.z);
  if (V.kind === 'scooter') { v.rotation.z = -steer * .25 * Math.min(1, Math.abs(V.speed) / 6); me.position.set(p.x - fx * .1, .45, p.z - fz * .1); me.rotation.y = v.rotation.y } else { me.position.set(p.x, 0, p.z); me.rotation.y = v.rotation.y }
  o.walkers.forEach(w2 => { const d = Math.hypot(w2.position.x - p.x, w2.position.z - p.z); if (d < 1.6 && Math.abs(V.speed) > 4 && !w2.userData.jmp) { w2.userData.jmp = 1; onceAt(w2, 'jump', 0, 'walk'); w2.position.x += (w2.position.x - p.x) * .8; w2.position.z += (w2.position.z - p.z) * .8; try { o.vox.shout('near', w2.position.x, w2.position.z, o.voxC) } catch (e) { } pop('😱 Attention! כמעט דרסת', '#ffcc33'); mod('fans', -1); setTimeout(() => w2.userData.jmp = 0, 3000) } });
  const sp = $('#spd'); if (sp) sp.textContent = Math.round(Math.abs(V.speed) * 3.6) + ' קמ״ש';
}
/* chases: a dog, a pack of fans – short, then they give up */
function startDog() {
  const o = W.o, me = o.me; const d = WD.dogModel(); let a = Math.random() * PI * 2, k = 0; while (k++ < 24 && !o.walkable(me.position.x + Math.cos(a) * 13, me.position.z + Math.sin(a) * 13)) a += .27; d.position.set(me.position.x + Math.cos(a) * 13, 0, me.position.z + Math.sin(a) * 13); W.s.add(d);
  o.chase = { kind: 'dog', who: [d], t: 14 }; pop('🐕 כלב רודף אחריך! תברח או תעצור ללטף', '#ffcc33'); tone(500, .1, 'square', .06); setTimeout(() => tone(420, .12, 'square', .06), 150);
}
function startFanChase() {
  const o = W.o, me = o.me; const ps = o.walkers.filter(p => !p.userData.talk2 && p.position.distanceTo(me.position) > 6 && p.position.distanceTo(me.position) < 30).slice(0, 5); if (ps.length < 2) return;
  ps.forEach(p => { p.userData.hold = 1; runA(p, 1.2) }); o.chase = { kind: 'fans', who: ps, t: 12 }; pop('📣 ״זה הוא!!״ – אוהדים רצים אחריך!', '#ffcc33'); roar(1.2, .12);
}
function chaseTick(dt, t) {
  const o = W.o, me = o.me, C = o.chase; C.t -= dt; const sp = C.kind === 'dog' ? 6.3 : 5.6;
  let caught = false;
  C.who.forEach(p => { const dx = me.position.x - p.position.x, dz = me.position.z - p.position.z, d = Math.hypot(dx, dz); if (d > 1.1) { const k = Math.min(d - 1, sp * dt) / d; const nx = p.position.x + dx * k, nz = p.position.z + dz * k; if (o.walkable(nx, nz) || C.kind === 'dog') { p.position.x = nx; p.position.z = nz } p.position.y = o.groundY(p.position.x, p.position.z); p.rotation.y = Math.atan2(dx, dz); if (p.userData.run) p.userData.run(t, 1) } else caught = true });
  if (C.kind === 'dog' && Math.random() < dt * 1.5) tone(520 + Math.random() * 80, .08, 'square', .05);
  if (caught) { o.chase = null; o.mode = 'busy'; input.x = input.y = 0; idle(me);
    if (C.kind === 'dog') { const d = C.who[0]; btns([{ t: '🐶 ללטף אותו', c: 'go', f: () => { onceAt(me, 'happyG', 0, 'idle'); mod('morale', 3); pop('🐶 הוא מכשכש בזנב!', '#fff'); setTimeout(() => { W.s.remove(d); parisUI() }, 1200) } }, { t: '🦴 לזרוק לו מקל', f: () => { onceAt(me, 'kick', 0, 'idle'); const a = me.rotation.y; const t0 = performance.now(); const run2 = () => { const k = (performance.now() - t0) / 1000; d.position.x += Math.sin(a) * .2; d.position.z += Math.cos(a) * .2; d.rotation.y = a; d.userData.run(k, 1); if (k < 2) requestAnimationFrame(run2); else W.s.remove(d) }; run2(); mod('morale', 2); parisUI() } }], '🐕 הכלב תפס אותך! הוא קופץ עליך') }
    else { C.who.forEach(p => { idle(p); p.rotation.y = Math.atan2(me.position.x - p.position.x, me.position.z - p.position.z); play(p, 'phone', .2) }); const rel = () => C.who.forEach(p => { p.userData.hold = 0; walkA(p) });
      btns([{ t: '🤳 סלפי עם כולם', c: 'go', f: () => { onceAt(me, 'cocky', 0, 'idle'); let n = 0; const fl = () => { shutter(); flashFx(); if (++n < 3) setTimeout(fl, 350); else { mod('fans', 3); rel(); parisUI() } }; setTimeout(fl, 400) } }, { t: '✍️ לחתום להם', f: () => autograph(ok => { mod('fans', ok ? 3 : 1); rel(); parisUI() }, 'shirt') }], '📣 האוהדים תפסו אותך!') }
    return }
  if (C.t <= 0) { o.chase = null; if (C.kind === 'dog') { const d = C.who[0]; pop('🐕 הכלב איבד עניין', '#fff'); setTimeout(() => W.s.remove(d), 100) } else { C.who.forEach(p => { p.userData.hold = 0; walkA(p) }); pop('🏃 ברחת מהאוהדים!', '#fff'); mod('fitness', 1) } }
}
/* dares and dilemmas that pop up in the street – say yes and you really do it */
const DARES = [
  { q: '😈 חבורה צעקה: ״אין לך אומץ לקפוץ למזרקה!״', y: '💦 לקפוץ!', n: '😎 לא בא לי', act: o => { const me = o.me; onceAt(me, 'jump', 0, 'idle'); for (let i = 0; i < 18; i++) { const sp = WD.emojiSprite('💧', .3); sp.position.set(me.position.x + (Math.random() - .5) * 2, me.position.y + .5 + Math.random(), me.position.z + (Math.random() - .5) * 2); W.s.add(sp); setTimeout(() => W.s.remove(sp), 900 + Math.random() * 500) } tone(200, .4, 'sine', .08); return new Promise(r => setTimeout(() => { mod('fans', 3); mod('coach', -1); mod('morale', 2); pop('💦 רטוב לגמרי – הסרטון ויראלי!', '#fff'); r() }, 1300)) } },
  { q: '🏃 נער מאתגר אותך למירוץ עד סוף הרחוב', y: '🏁 יאללה מירוץ', n: '🙅 אני חוסך כוח', act: o => tapGame('🏃 רוץ! הקש מהר מהר', 18, 5).then(ok => { const me = o.me; runA(me, 1.3); const t0 = performance.now(), a = me.rotation.y; const go = () => { const k = (performance.now() - t0) / 1000; const nx = me.position.x + Math.sin(a) * .15, nz = me.position.z + Math.cos(a) * .15; if (o.walkable(nx, nz)) { me.position.x = nx; me.position.z = nz } if (k < 1.4) requestAnimationFrame(go); else { idle(me); onceAt(me, ok ? 'happyG' : 'sigh', 0, 'idle') } }; go(); mod('fitness', 1); mod('energy', -4); mod('fans', ok ? 2 : 0); pop(ok ? '🏆 ניצחת אותו בקלות!' : '😅 הנער ניצח!', '#fff') }) },
  { q: '📸 פפראצי מציע ₪500 על תמונה בלעדית שלך', y: '💶 לקחת את הכסף', n: '🙅 בלי צלמים', act: o => { onceAt(o.me, 'cocky', 0, 'idle'); let n = 0; const fl = () => { shutter(); flashFx(); if (++n < 4) setTimeout(fl, 250) }; fl(); return new Promise(r => setTimeout(() => { mod('money', 500); mod('coach', -2); pop('💶 +₪500 – אבל המאמן לא אוהב כותרות', '#ffcc33'); r() }, 1400)) } },
  { q: '🎤 נגן רחוב: ״תשיר איתי שיר אחד?״', y: '🎤 לשיר!', n: '🙈 אני מתבייש', act: o => beatGame('🎤 שיר בקצב! לחץ כשהעיגול ירוק', 6, h => play(o.me, h % 2 ? 'dance' : 'happyG', .2)).then(h => { play(o.me, 'idle', .3); mod('fans', h >= 4 ? 3 : 1); mod('morale', 2); pop(h >= 4 ? '🎶 קהל שלם שר איתך!' : '🎶 זייפת קצת 😂', '#fff') }) },
  { q: '👵 גברת מבוגרת מבקשת עזרה עם השקיות עד הפינה', y: '🛍️ בטח, אני אעזור', n: '⏩ אני ממהר', act: o => { const me = o.me; const g = person({ kind: 'woman', tint: 0x8d6e63, skin: SKIN[0], hair: 0xdddddd }); g.position.set(me.position.x + 1, me.position.y, me.position.z); W.s.add(g); const sp = WD.emojiSprite('🛍️', .5); me.add(sp); sp.position.set(.35, .9, .2); walkA(me); walkA(g); const t0 = performance.now(), a = me.rotation.y; return new Promise(r => { const go = () => { const k = (performance.now() - t0) / 1000; [me, g].forEach(p => { const nx = p.position.x + Math.sin(a) * .04, nz = p.position.z + Math.cos(a) * .04; if (o.walkable(nx, nz)) { p.position.x = nx; p.position.z = nz } p.rotation.y = a }); if (k < 3) requestAnimationFrame(go); else { idle(me); idle(g); me.remove(sp); onceAt(g, 'happyG', 0, 'idle'); say('״Merci, mon chéri! אתה ילד טוב!״', g); mod('fans', 2); mod('morale', 3); setTimeout(() => { W.s.remove(g); r() }, 1800) } }; go() }) } },
  { q: '🧃 מישהו מציע לך משקה אנרגיה זרחני ״מיוחד״ לפני האימון', y: '🥤 לשתות', n: '🚫 לא שותה דברים מוזרים', act: o => new Promise(r => eatScene(o.me, '🥤', 2, '🥤 לגימה...', () => { if (Math.random() < .35) { mod('fitness', -3); pop('🤢 כאב בטן נוראי...', '#ff6b6b') } else { mod('energy', 14); pop('⚡ וואו, יש לך כנפיים!', '#7cff7c') } r() })) },
  { q: '⚽ ילדים: ״תעשה לנו 10 קפיצות עם הכדור!״', y: '⚽ קדימה', n: '🙂 אולי בפעם אחרת', act: o => tapGame('⚽ הקפצות! הקש בקצב', 10, 6).then(ok => { onceAt(o.me, ok ? 'cocky' : 'sigh', 0, 'idle'); mod('fans', ok ? 3 : 1); pop(ok ? '⚽ 10/10 – הילדים בטירוף!' : '⚽ הכדור ברח ל-6...', '#fff') }) },
  { q: '🪩 חברים שולחים: ״מסיבה הלילה ב-Le Club! באים?״', y: '🪩 יאללה מסיבה', n: '😴 מחר אימון', cond: () => S.time >= 18 * 60, act: o => new Promise(() => parisClub()) },
];
function dare() {
  const o = W.o; if (o.mode !== 'walk' || o.veh) return; const L = DARES.filter(d => !d.cond || d.cond()); const d = rnd(L);
  o.mode = 'busy'; input.x = input.y = 0; idle(o.me); tone(880, .08); setTimeout(() => tone(1100, .08), 120);
  btns([{ t: d.y, c: 'go', f: () => { const p = d.act(o); (p && p.then ? p : Promise.resolve()).then(() => setTimeout(() => cont('המשך ←', parisUI), 700)) } }, { t: d.n, f: () => { mod('morale', -1); parisUI() } }], d.q);
}
/* ================= the mall ================= */
const lkOut = () => { const L = lk(); const O = S.outfit; return O ? Object.assign(L, { shirt: O.shirt, shorts: O.pants, socks: 0xf2f2f2, num: undefined, name: undefined, capHat: O.cap || undefined }) : L };
const GAMES = [
  { id: 'zori', n: 'Zori', e: '🦊', p: 49, c1: '#ff9a3c', c2: '#7b2cbf' }, { id: 'jeti', n: 'Jeti Jump', e: '🍄', p: 59, c1: '#4fc3f7', c2: '#1565c0' },
  { id: 'kitlab', n: 'KIT LAB', e: '👕', p: 39, c1: '#ff5252', c2: '#212121' }, { id: 'turbo', n: 'Turbo Paws', e: '🐾', p: 69, c1: '#ffd400', c2: '#e65100' },
  { id: 'pip', n: "Pip's Big Swim", e: '🐠', p: 45, c1: '#26c6da', c2: '#004d61' }, { id: 'lemon', n: 'Lemon Lane', e: '🍋', p: 35, c1: '#fff176', c2: '#7cb342' },
  { id: 'robo', n: 'Robo Dojo', e: '🤖', p: 59, c1: '#b0bec5', c2: '#37474f' }, { id: 'rush', n: 'Rush Rider', e: '🛵', p: 55, c1: '#ff4081', c2: '#311b92' }];
const TOPS = [['לבנה', 0xf2f2f2, 120], ['שחורה', 0x1b1b1b, 120], ['נייבי', 0x1d3557, 140], ['זית', 0x6b7a3a, 150], ['צהובה', 0xf5c400, 130], ['ורודה', 0xff8fab, 130], ['אדומה', 0xd62828, 130], ['תכלת', 0x8ecae6, 140]];
const PANTS = [['ג׳ינס כחול', 0x3a5a8a, 220], ['שחורים', 0x151515, 200], ['בז׳', 0xc8b48a, 190], ['אפורים', 0x7a7a7a, 180], ['לבנים', 0xeeeeee, 210]];
const CAPS = [['בלי כובע', 0, 0], ['כובע שחור', 0x111111, 90], ['כובע לבן', 0xf2f2f2, 90], ['כובע אדום', 0xd62828, 90], ['כובע ירוק', 0x2e7d32, 90]];
const ACTS = [['ליאור זוהר', 'לילה בקניון'], ['מאיה דיאמונד', 'לב של זהב'], ['טל רימון', 'יאללה רוקדים']];
function keepOf(o) { return (o.friends || []).map(f => [f.userData.fid, f.userData.name2]) }
function mall(res) {
  const keep = res ? (res.friends || []) : keepOf(W.o);
  setMood('party'); WD.wMall(lkOut()); const o = W.o; o.keep = keep; o.friends = []; o.fanT = res ? 14 : 7;
  if (res && res.at) { o.me.position.set(res.at[0], 0, res.at[1]); o.me.rotation.y = 0 }
  keep.forEach(([id, n], i) => { const f = mkFriend(id); f.userData.fid = id; f.userData.name2 = n; f.position.set(o.me.position.x + (i ? -1.2 : 1.2), 0, o.me.position.z + 1.2); W.s.add(f); o.friends.push(f) });
  const base = W.u; W.u = (dt, t) => { base(dt, t); if (W.o !== o) return; mallTick(dt) };
  if (!res) say('🛍️ ברוך הבא לקניון! YAYA GAMES, חנות בגדים, מסעדת סושי – ויש הופעה על הבמה 🎤');
  mallUI();
}
function mallUI() {
  const o = W.o; o.mode = 'walk'; o.near = undefined;
  overlay(`<div class="cap">🛍️ GALERIES MALL · ${fmt(S.time)} · ₪${S.money.toLocaleString()}</div>`);
  ui.innerHTML = ''; const c = document.createElement('div'); c.className = 'ctrl'; ui.appendChild(c); joystick(c);
  const a = document.createElement('div'); a.className = 'acts'; c.appendChild(a);
  const ab = mk('התקרב לטבעת זוהרת', 'gold'); ab.id = 'act'; ab.disabled = true; ab.onclick = () => { click(); if (o.near) mallSpot(o.near) }; a.appendChild(ab);
  const nt = document.createElement('div'); nt.className = 'small'; nt.textContent = '🎮 YAYA GAMES · 👕 בגדים · 🍣 סושי · 🎤 הופעה · 🚪 יציאה'; a.appendChild(nt);
}
function followFriends(o, dt) {
  const me = o.me; o.friends.forEach((f, i) => { const tgt = me.position.clone().add(new THREE.Vector3(Math.sin(me.rotation.y + PI + (i ? -.6 : .6)) * 1.6, 0, Math.cos(me.rotation.y + PI + (i ? -.6 : .6)) * 1.6)); const d = tgt.clone().sub(f.position); d.y = 0; const L = d.length(); if (L > .25) { f.position.addScaledVector(d.normalize(), Math.min(L, dt * (L > 3 ? 6 : 3.5))); turnTo(f, Math.atan2(d.x, d.z), dt, 8); L > 3 ? runA(f, 1) : walkA(f, 1.1) } else { idle(f); turnTo(f, me.rotation.y, dt, 3) } });
}
function mallTick(dt) {
  const o = W.o, me = o.me; if (o.mode !== 'walk') return;
  const v = readMove(), sp = 4.4;
  if (v.m > .1) { const nx = me.position.x + v.x * sp * dt * v.m, nz = me.position.z + v.y * sp * dt * v.m; if (o.walkable(nx, me.position.z)) me.position.x = nx; if (o.walkable(me.position.x, nz)) me.position.z = nz; turnTo(me, Math.atan2(v.x, v.y), dt, 10); v.m > .6 ? runA(me, .8 + v.m * .4) : walkA(me, 1.2) } else idle(me);
  followFriends(o, dt);
  let best = null, bd = 1.5; for (const k in o.st) { const s = o.st[k]; const d = Math.hypot(me.position.x - s.x, me.position.z - s.z); if (d < bd) { bd = d; best = k } }
  if (best !== o.near) { o.near = best; const ab = $('#act'); if (ab) { ab.disabled = !best; ab.innerHTML = best ? o.st[best].txt : 'התקרב לטבעת זוהרת' } }
  o.clk = (o.clk || 0) + dt; if (o.clk > 6) { o.clk = 0; S.time += 5; const cp = ov.querySelector('.cap'); if (cp) cp.textContent = `🛍️ GALERIES MALL · ${fmt(S.time)} · ₪${S.money.toLocaleString()}` }
  o.fanT -= dt; if (o.fanT <= 0) { o.fanT = 18 + Math.random() * 14; mallFans() }
}
/* fans spot you and rush over with their phones */
function mallFans() {
  const o = W.o, me = o.me; if (o.mode !== 'walk') return;
  const near = o.shoppers.filter(p => !p.userData.hold).sort((a, b) => a.position.distanceTo(me.position) - b.position.distanceTo(me.position)).slice(0, 3);
  o.mode = 'busy'; input.x = input.y = 0; idle(me); say('😱 ״זה הוא!! השחקן!!״ – אוהדים רצים אליך!');
  tone(1200, .08); setTimeout(() => tone(1500, .08), 120);
  const spots = [[-1.1, 1.3], [1.1, 1.3], [0, 1.8]];
  near.forEach((p, i) => { p.userData.hold = 1; const tx = me.position.x + spots[i][0], tz = me.position.z + spots[i][1]; const s0 = p.position.clone(), t0 = performance.now(); runA(p, 1.2); const go = () => { const k = Math.min(1, (performance.now() - t0) / 900); p.position.lerpVectors(s0, new THREE.Vector3(tx, 0, tz), k); p.rotation.y = Math.atan2(tx - s0.x, tz - s0.z); if (k < 1) requestAnimationFrame(go); else { p.rotation.y = Math.atan2(me.position.x - tx, me.position.z - tz); play(p, 'phone', .2) } }; go() });
  me.rotation.y = 0;
  const free = () => { near.forEach(p => { p.userData.hold = 0; walkA(p) }); mallUI() };
  setTimeout(() => {
    btns([{ t: '🤳 סלפי עם כולם!', c: 'go', f: () => { onceAt(me, 'cocky', 0, 'idle'); near.forEach(p => onceAt(p, 'happyG', 0, 'idle')); let n = 0; const fl = () => { shutter(); flashFx(); if (++n < 3) setTimeout(fl, 350); else { mod('fans', 3); mod('morale', 2); pop('📸 הסלפי עף בטיקטוק!', '#fff'); setTimeout(free, 700) } }; setTimeout(fl, 500) } },
      { t: '✍️ לחתום לכולם', f: () => autograph(ok => { mod('fans', ok ? 3 : 1); near.forEach(p => onceAt(p, 'jump', 0, 'idle')); setTimeout(free, 600) }, 'shirt') },
      { t: '🏃 לברוח לחנות', f: () => { mod('fans', -1); near.forEach(p => onceAt(p, 'sigh', 0, 'idle')); pop('האוהדים התאכזבו 😕', '#ffcc33'); setTimeout(free, 500) } }], 'אוהדים מסביבך עם טלפונים!');
  }, 950);
}
function mallSpot(k) {
  const o = W.o, me = o.me; o.mode = 'busy'; input.x = input.y = 0; idle(me);
  const keep = keepOf(o);
  if (k === 'exit') { overlay('<div class="cap">🚪 יוצא חזרה לרחוב</div>'); return setTimeout(() => paris({ at: 'mall', friends: keep }), 300) }
  if (k === 'stage') return concert();
  addTime(10);
  if (k === 'games') return gamesShop(keep);
  if (k === 'clothes') return clothesShop(keep);
  if (k === 'sushi') return sushiBar(keep);
}
function gamesShop(keep) {
  setMood('calm'); WD.wShop('games', lkOut(), { games: GAMES }); const o = W.o; S.own = S.own || {}; S.own.games = S.own.games || {};
  o.me.position.set(-1, 0, 1.8); idle(o.me); onceAt(o.clerk, 'happyG', 0, 'idle');
  overlay('<div class="cap">🎮 YAYA GAMES</div>'); say('״ברוך הבא ל-YAYA GAMES! כל המשחקים של הסטודיו פה 🎮״', o.clerk);
  const list = () => { overlay(`<div class="cap">🎮 YAYA GAMES · ₪${S.money.toLocaleString()}</div>`); btns([...GAMES.map(g => ({ t: `${g.e} ${g.n} · ${S.own.games[g.id] ? '✔ כבר שלך' : '₪' + g.p}`, c: S.own.games[g.id] ? '' : 'gold', f: () => S.own.games[g.id] ? (pop('כבר יש לך את המשחק הזה 🎮', '#fff'), list()) : buyGame(g) })), { t: '↩ חזרה לקניון', c: 'go', f: () => mall({ at: [-5.6, 12.4], friends: keep }) }], 'איזה משחק לקנות?') };
  const buyGame = g => {
    if (S.money < g.p) { say('״חסר לך קצת כסף 😅״', o.clerk); return list() }
    say(`״${g.n}? בחירה מעולה! רוצה לנסות במכונת ההדגמה?״`, o.clerk);
    btns([{ t: '🕹️ לנסות ולקנות', c: 'go', f: () => { onceAt(o.me, 'happyG', 0, 'idle'); tapGame(`${g.e} ${g.n} – הקש מהר לצבור נקודות!`, 12, 6).then(ok => { pop(ok ? '🏆 שיא חדש בהדגמה!' : 'כמעט! 😄', ok ? '#7cff7c' : '#fff'); done() }) } }, { t: '💳 רק לקנות', f: () => done() }], '');
    const done = () => { S.money -= g.p; S.own.games[g.id] = 1; hud(); saveG(); win(); mod('morale', 2); const sp = WD.emojiSprite(g.e, .6); sp.position.set(o.me.position.x, 1.4, o.me.position.z + .4); W.s.add(sp); onceAt(o.me, 'cocky', 0, 'idle'); setTimeout(() => sp.parent && W.s.remove(sp), 1500); card(g.e, 'משחק חדש!', g.n, `שילמת ₪${g.p}. אפשר לשחק בו בערבים 🎮`); cont('עוד משחקים ←', list) };
  };
  list();
}
function clothesShop(keep) {
  setMood('calm'); WD.wShop('clothes', lkOut()); const o = W.o; S.own = S.own || {};
  const cur = S.outfit ? Object.assign({}, S.outfit) : { shirt: 0xf2f2f2, pants: 0x3a5a8a, cap: 0, cost: 0 }; const pr = { top: 0, pants: 0, cap: 0 };
  o.me.position.set(-5.2, 0, 1.5); o.me.rotation.y = .9; idle(o.me);
  o.camF = () => { W.c.position.set(-2.6, 1.75, 3.6); W.c.lookAt(-5.6, 1.1, 1.4) };
  say('״היי! תבחר מה בא לך ותמדוד מול המראה 👕״', o.clerk); onceAt(o.clerk, 'happyG', 0, 'idle');
  const redress = () => { const L = Object.assign(lk(), { shirt: cur.shirt, shorts: cur.pants, socks: 0xf2f2f2, num: undefined, name: undefined, capHat: cur.cap || undefined }); const nm = person(L); nm.position.copy(o.me.position); nm.rotation.y = .9; W.s.remove(o.me); const i = W.chars.indexOf(o.me); if (i >= 0) W.chars.splice(i, 1); W.s.add(nm); o.me = nm; onceAt(nm, 'cocky', 0, 'idle'); tone(900, .05) };
  redress();
  const total = () => pr.top + pr.pants + pr.cap;
  const menu = () => { overlay(`<div class="cap">👕 URBAN STYLE · סה״כ ₪${total()} · יש לך ₪${S.money.toLocaleString()}</div>`); btns([
    { t: '👕 חולצה', f: () => pick(TOPS, (it) => { cur.shirt = it[1]; pr.top = it[2] }) }, { t: '👖 מכנסיים', f: () => pick(PANTS, (it) => { cur.pants = it[1]; pr.pants = it[2] }) }, { t: '🧢 כובע', f: () => pick(CAPS, (it) => { cur.cap = it[1]; pr.cap = it[2] }) },
    { t: `🛍️ לקנות וללבוש · ₪${total()}`, c: 'gold', f: () => { if (S.money < total()) { say('״אין מספיק כסף לכל הלוק 😬״', o.clerk); return menu() } S.money -= total(); S.outfit = { shirt: cur.shirt, pants: cur.pants, cap: cur.cap }; hud(); saveG(); win(); mod('morale', 3); mod('fans', 1); onceAt(o.me, 'happyG', 0, 'idle'); say('״אתה נראה מיליון דולר! 😍״', o.clerk); pr.top = pr.pants = pr.cap = 0; cont('↩ חזרה לקניון', () => mall({ at: [5.6, 12.4], friends: keep })) } },
    ...(S.outfit ? [{ t: '⚽ לחזור לבגדי הקבוצה', f: () => { S.outfit = null; saveG(); cur.shirt = 0xf2f2f2; pop('חזרת לתלבושת הקבוצה', '#fff'); o.me.visible = false; const L = lk(); const nm = person(L); nm.position.copy(o.me.position); nm.rotation.y = o.me.rotation.y; W.s.remove(o.me); W.s.add(nm); o.me = nm; menu() } }] : []),
    { t: '↩ יציאה מהחנות', c: 'go', f: () => mall({ at: [5.6, 12.4], friends: keep }) }], 'בחר פריט, תמדוד מול המראה');
  };
  const pick = (L, set) => btns([...L.map(it => ({ t: `${it[0]}${it[2] ? ' · ₪' + it[2] : ''}`, f: () => { set(it); redress(); pick(L, set) } })), { t: '✔ זה טוב', c: 'go', f: menu }], 'מודד... לחץ כדי להחליף');
  menu();
}
function sushiBar(keep) {
  setMood('calm'); WD.wShop('sushi', lkOut()); const o = W.o, me = o.me;
  me.userData.sit = true; me.position.set(0, WD.sitY(.75), .25); me.rotation.y = PI; play(me, 'sitIdle', .2);
  o.camF = () => { W.c.position.set(1.3, 2.7, 2.3); W.c.lookAt(0, .9, -1.6) };
  overlay('<div class="cap">🍣 SAKURA SUSHI · מסוע</div>'); say('״Irasshaimase! הצלחות עוברות על המסוע – תתפוס מה שבא לך 🍣״', o.chef);
  const taken = [];
  const grab = () => { const p = o.plates.filter(q => !q.userData.taken).sort((a, b) => Math.abs(a.position.x) - Math.abs(b.position.x))[0]; if (!p || Math.abs(p.position.x) > .55) { pop('פספסת! חכה שהצלחת תגיע מולך', '#ffcc33'); return } p.userData.taken = 1; p.position.set(-.6 + taken.length * .4, .76, -.5); taken.push(p.userData.it); tone(880, .05); onceAt(me, 'ack', 0, 'sitIdle'); pop(`${p.userData.it[0]} ${p.userData.it[1]} · ₪${p.userData.it[2]}`, '#7cff7c'); ui.querySelector('.msg') && (ui.querySelector('.msg').textContent = `לקחת ${taken.length} צלחות · ₪${taken.reduce((a, b) => a + b[2], 0)}`); if (taken.length >= 4) eatAll() };
  const eatAll = () => { if (!taken.length) return pop('לא לקחת עדיין צלחת 🍣', '#fff'); const sum = taken.reduce((a, b) => a + b[2], 0); let i = 0; const next = () => { if (i < taken.length) { const it = taken[i++]; return eatScene(me, it[0], 2, `${it[0]} ${it[1]} – הקש לכל ביס`, next) } const pay = Math.min(sum, S.money); mod('money', -pay); mod('energy', 4 + taken.length * 2); mod('fitness', 1); mod('morale', 2); say(`״Arigato! ₪${sum} – תודה ובתיאבון!״`, o.chef); onceAt(o.chef, 'happyG', 0, 'phone'); cont('↩ חזרה לקניון', () => { me.userData.sit = false; mall({ at: [-5.6, -5.6], friends: keep }) }) }; next() };
  btns([{ t: '🥢 לתפוס צלחת', c: 'gold', f: grab }, { t: '🍽️ סיימתי – לאכול', c: 'go', f: eatAll }], 'תפוס צלחת כשהיא מולך (עד 4)');
  ui.querySelectorAll('button').forEach(b => { const f = b.onclick; b.onclick = e => { f && f(e); b.disabled = false } });
}
/* concert on the mall stage – dance in the crowd, maybe the singer pulls you up */
function concert() {
  const o = W.o, me = o.me, keep = keepOf(o);
  choice(ACTS.map(([n, s]) => ({ t: `🎤 ${n} – ״${s}״`, n, s })), 'מי מופיע עכשיו? (בחר הופעה)', ch => {
    setMood('party'); overlay(`<div class="cap">🎤 ${ch.n} · ״${ch.s}״ · חי בקניון!</div>`);
    me.position.set(0, 0, -10.2); me.rotation.y = PI; o.friends.forEach((f, i) => { f.position.set(i ? -1.3 : 1.3, 0, -10); f.rotation.y = PI; play(f, i ? 'rumba' : 'dance', .2) });
    o.camF = (dt, t) => { W.c.position.set(Math.sin(t * .25) * 3, 2.4, -6.5); W.c.lookAt(0, 1.8, -14) };
    roar(1.2, .15); say(`״קניון, אתם איתי?! 🎶״ – ${ch.n}`);
    const moves = ['dance', 'rumba', 'dance2', 'dance', 'breakdance', 'dance2'];
    beatGame('רקוד בקצב! לחץ כשהעיגול ירוק', 8, h => play(me, moves[h % moves.length], .2)).then(hits => {
      play(me, 'idle', .3); mod('morale', 2 + Math.floor(hits / 2)); mod('energy', -6);
      const end = () => { o.camF = null; play(o.singer, 'dance2'); cont('↩ להמשיך בקניון', () => { me.position.set(0, 0, -9.5); me.position.y = 0; addTime(40); mallUI() }) };
      if (hits >= 5) {
        say(`״רגע רגע... תראו מי פה! עלה לבמה! 🔥״ – ${ch.n}`, o.singer); onceAt(o.singer, 'happyG', 0, 'dance2'); roar(1.6, .25);
        setTimeout(() => { me.position.set(1.4, .6, -15.6); me.rotation.y = 0; o.camF = (dt, t) => { W.c.position.set(Math.sin(t * .4) * 2.5, 2.2, -9.4); W.c.lookAt(0, 1.6, -15.6) }; overlay(`<div class="cap">🎤 על הבמה עם ${ch.n}!</div>`);
          btns([{ t: '🕺 לרקוד איתה על הבמה', c: 'go', f: () => { play(me, 'breakdance', .2); let n = 0; const fl = () => { shutter(); if (++n < 4) setTimeout(fl, 300) }; fl(); setTimeout(() => { play(me, 'dance2', .2); mod('fans', 5); pop('🔥 הסרטון ויראלי – מיליון צפיות!', '#ff9bd2'); setTimeout(() => { me.position.y = 0; end() }, 1600) }, 1600) } },
            { t: '👋 לנופף לקהל ולרדת', f: () => { onceAt(me, 'happyG', 0, 'idle'); mod('fans', 2); setTimeout(() => { me.position.y = 0; end() }, 1200) } }], 'כל הקניון צועק את השם שלך!') }, 1300);
      } else { say('ערב כיפי בהופעה 🎶'); end() }
    });
  });
}
/* ---------- the bakery: walk in, take a basket, pick what you want, pay at the till ---------- */
const BAKE = {
  display: [['🥐', 'קרואסון חמאה', 12, { energy: 3 }], ['🥨', 'בייגלה צרפתי', 8, { energy: 2 }], ['🍩', 'דונאט שוקולד', 10, { energy: 2, fitness: -1 }]],
  bread: [['🥖', 'באגט טרי', 9, { energy: 3 }], ['🍞', 'לחם מחמצת', 22, { energy: 4 }], ['🧀', 'גבינה צרפתית', 35, { morale: 2 }]],
  trays: [['🍪', 'עוגיות שוקולד צ׳יפס', 18, { morale: 2 }], ['🧁', 'מאפין אוכמניות', 14, { energy: 2 }], ['🥧', 'טארט תפוחים', 26, { morale: 2 }]],
  sweets: [['🍫', 'קופסת פרלינים', 45, { morale: 3 }], ['🍬', 'קופסת מקרונים', 38, { morale: 3 }]],
};
function bakery() {
  const pr = W.o; const keepFriends = (pr.friends || []).map(f => [f.userData.fid, f.userData.name2]);
  setMood('home'); WD.wBakery(lkOut()); const o = W.o; o.basket = []; o.hasB = false; o.paid = false; o.keep = keepFriends;
  const base = W.u; W.u = (dt, t) => { base(dt, t); if (W.o !== o) return; bakeryTick(dt) };
  onceAt(o.baker, 'happyG', 0, 'idle'); say('״Bonjour! ברוך הבא למאפייה! קח סל ותבחר מה שבא לך 🥐״', o.baker);
  bakeryUI();
}
function basketTxt(o) { const n = o.basket.length, sum = o.basket.reduce((a, b) => a + b[2], 0); return `🧺 ${n} פריטים · ₪${sum}` }
function bakeryUI() {
  const o = W.o; o.mode = 'walk'; o.near = undefined;
  overlay(`<div class="cap">🥖 Boulangerie · ${o.hasB ? basketTxt(o) : 'בלי סל'} · ₪${S.money.toLocaleString()}</div>`);
  ui.innerHTML = ''; const c = document.createElement('div'); c.className = 'ctrl'; ui.appendChild(c); joystick(c);
  const a = document.createElement('div'); a.className = 'acts'; c.appendChild(a);
  const ab = mk('התקרב לטבעת', 'gold'); ab.id = 'act'; ab.disabled = true; ab.onclick = () => { click(); if (o.near) bakerySpot(o.near) }; a.appendChild(ab);
  if (o.hasB) { const bb = mk(basketTxt(o), ''); bb.onclick = () => { click(); showBasket() }; a.appendChild(bb) }
}
function bakeryTick(dt) {
  const o = W.o, me = o.me; if (o.mode !== 'walk') return;
  const v = readMove(), sp = 3.2;
  if (v.m > .1) { const nx = me.position.x + v.x * sp * dt * v.m, nz = me.position.z + v.y * sp * dt * v.m; if (o.walkable(nx, me.position.z)) me.position.x = nx; if (o.walkable(me.position.x, nz)) me.position.z = nz; turnTo(me, Math.atan2(v.x, v.y), dt, 10); walkA(me, 1.1) } else idle(me);
  let best = null, bd = 1.1; for (const k in o.st) { const s = o.st[k]; const d = Math.hypot(me.position.x - s.x, me.position.z - s.z); if (d < bd) { bd = d; best = k } }
  if (best !== o.near) { o.near = best; const ab = $('#act'); if (ab) { ab.disabled = !best; ab.innerHTML = best ? o.st[best].txt : 'התקרב לטבעת' } }
}
function bakerySpot(k) {
  const o = W.o, me = o.me;
  if (k === 'basket') { if (o.hasB) return pop('כבר יש לך סל 🧺', '#fff'); o.hasB = true; o.cb.visible = true; tone(700, .05); pop('🧺 לקחת סל קניות', '#7cff7c'); return bakeryUI() }
  if (k === 'exit') {
    if (o.basket.length && !o.paid) { o.mode = 'busy'; expr(o.baker, 'shout'); onceAt(o.baker, 'angry', 0, 'idle'); say('״Monsieur! היי! לא שילמת על הסל!״ 😠', o.baker); return cont('אופס... לחזור לקופה', bakeryUI) }
    o.mode = 'busy'; overlay('<div class="cap">🚪 יוצא חזרה לרחוב</div>'); return setTimeout(() => paris({ at: 'bakery', friends: o.keep }), 300);
  }
  if (k === 'pay') {
    if (!o.basket.length) { say('״הסל ריק! תבחר משהו טעים 😊״', o.baker); return }
    return checkout();
  }
  if (!o.hasB) { say('״קח קודם סל ליד הכניסה 🧺״', o.baker); return pop('קח סל ליד הדלת', '#ffcc33') }
  const items = BAKE[k]; o.mode = 'busy'; input.x = input.y = 0; idle(me);
  const pick = () => btns([...items.map(it => ({ t: `${it[0]} ${it[1]} · ₪${it[2]}`, f: () => { o.basket.push(it); onceAt(me, 'ack', 0, 'idle'); tone(880, .05); const s = WD.emojiSprite(it[0], .14); const n = o.inBasket.children.length; s.position.set(((n % 3) - 1) * .09, .08 + Math.floor(n / 3) * .05, ((n % 2) - .5) * .08); o.inBasket.add(s); pop(`${it[0]} נוסף לסל`, '#7cff7c'); overlay(`<div class="cap">🥖 Boulangerie · ${basketTxt(o)} · ₪${S.money.toLocaleString()}</div>`); pick() } })), { t: '✔ סיימתי כאן', c: 'go', f: bakeryUI }], `${o.st[k].txt} – מה לשים בסל?`);
  pick();
}
function showBasket() {
  const o = W.o; o.mode = 'busy'; input.x = input.y = 0;
  if (!o.basket.length) { pop('הסל ריק', '#fff'); return bakeryUI() }
  btns([...o.basket.map((it, i) => ({ t: `✕ ${it[0]} ${it[1]} · ₪${it[2]}`, f: () => { o.basket.splice(i, 1); const s = o.inBasket.children[o.inBasket.children.length - 1]; s && o.inBasket.remove(s); showBasket() } })), { t: '↩ חזרה לקניות', c: 'go', f: bakeryUI }], `${basketTxt(o)} – לחץ על פריט כדי להוציא אותו`);
}
function checkout() {
  const o = W.o, me = o.me, sum = o.basket.reduce((a, b) => a + b[2], 0); o.mode = 'busy'; input.x = input.y = 0; idle(me); me.rotation.y = Math.atan2(o.baker.position.x - me.position.x, o.baker.position.z - me.position.z);
  overlay(`<div class="cap">💳 קופה</div><div class="offer"><b>🧾 קבלה – Boulangerie</b>${o.basket.map(it => `<span>${it[0]} ${it[1]} · ₪${it[2]}</span>`).join('')}<span><b>סה״כ: ₪${sum}</b></span></div>`);
  say(`״זה יהיה ₪${sum}. ☕ להוסיף אספרסו ב-₪14?״`, o.baker);
  const payNow = (coffee) => { const tot = sum + (coffee ? 14 : 0); if (S.money < tot) { say('״אוי... אין מספיק כסף בכרטיס 😬״', o.baker); return showBasket() } if (coffee) o.basket.push(['☕', 'אספרסו', 14, { energy: 4 }]); mod('money', -tot); o.paid = true; tone(1200, .08); setTimeout(() => tone(1500, .1), 120); onceAt(o.baker, 'happyG', 0, 'idle'); say('״Merci! תהנה! 🥐״', o.baker);
    const fxAll = {}; o.basket.forEach(it => Object.entries(it[3]).forEach(([k, v]) => fxAll[k] = (fxAll[k] || 0) + v)); const eat = o.basket.find(it => it[0] !== '🧀' && it[0] !== '🍫' && it[0] !== '🍬') || o.basket[0];
    btns([{ t: `😋 לאכול עכשיו את ה${eat[1]}`, c: 'go', f: () => eatScene(me, eat[0], 3, `${eat[0]} הקש לכל ביס`, () => { fx(fxAll); pop('טעים ברמות! 🤤', '#7cff7c'); bakeryUI() }) }, { t: '🛍️ לשמור לאחר כך', f: () => { fx(fxAll); bakeryUI() } }], '');
  };
  btns([{ t: '💳 לשלם', c: 'go', f: () => payNow(false) }, { t: '☕ כן, עם אספרסו', f: () => payNow(true) }, { t: '↩ עוד לא', f: bakeryUI }], '');
}
function evening() { setMood('home');
  WD.wHome(lk(), true, S.own); S.time = Math.max(S.time, 19 * 60); hud();
  overlay(`<div class="cap">🌆 ערב בבית · ${fmt(S.time)}</div>`);
  foodPick(shuffle(FOODS.dinner).slice(0, 3), 1, sel => eatScene(W.o.me, sel[0].e, 3, '🍽️ ארוחת ערב – הקש לכל ביס', () => {
    fx(sel[0].fx); const ev = (DAYS[S.day].pre || Math.random() < .7) ? pickEvent('evening') : null;
    const after = () => {
      if (!W.o.me) WD.wHome(lk(), true, S.own);
      W.o.phoneMode = false; overlay('<div class="cap">🌙 כבר מאוחר...</div>');
      btns([{ t: '🛍️ חנות – לבזבז את הכסף', c: 'gold', f: () => shop(after) }, { t: '😴 ללכת לישון ב-22:30', c: 'go', f: () => night(36) }, { t: '📱 לגלול בטלפון עד 1 בלילה', f: () => scrollPhone(() => { mod('morale', 3); night(18) }) }], DAYS[S.day].pre ? 'מחר משחק! כדאי לישון טוב.' : '');
    };
    if (ev) { W.o.ring = true; tone(990, .1); setTimeout(() => { W.o.ring = false; runEvent(ev, after) }, 600) } else after();
  }));
}
const SHOP = [
  { id: 'coffee', n: 'מכונת אספרסו מקצועית', e: '☕', p: 4000, d: 'קפה מושלם כל בוקר', fx: { morale: 2 } },
  { id: 'tv', n: 'מסך ענק 85 אינץ׳', e: '📺', p: 9000, d: 'רואים את המסך בסלון', fx: { morale: 4 } },
  { id: 'chain', n: 'שרשרת זהב', e: '📿', p: 12000, d: 'רואים אותה על השחקן', fx: { fans: 3, morale: 3 } },
  { id: 'chef', n: 'שף פרטי', e: '👨‍🍳', p: 18000, d: 'רק אוכל בריא בבוקר', fx: { fitness: 3 } },
  { id: 'watch', n: 'שעון יוקרה', e: '⌚', p: 25000, d: 'רואים אותו על היד', fx: { fans: 3, morale: 4 } },
  { id: 'car', n: 'רכב ספורט', e: '🏎️', p: 60000, d: 'נוסע לאימון בלי אוטובוס', fx: { morale: 8, fans: 4 } },
  { id: 'villa', n: 'וילה על הים', e: '🏡', p: 150000, d: 'בית חדש עם קיר זכוכית לים', fx: { morale: 12 } },
  { id: 'pool', n: 'בריכה בוילה', e: '🏊', p: 40000, req: 'villa', d: '+אנרגיה כל לילה', fx: { morale: 5 } },
  { id: 'yacht', n: 'יאכטה', e: '🛥️', p: 250000, req: 'villa', d: 'עוגנת מול הוילה', fx: { morale: 10, fans: 6 } },
];
function shop(back) {
  S.own = S.own || {};
  overlay('<div class="cap">🛍️ החנות · יש לך ₪' + S.money.toLocaleString() + '</div>');
  ui.innerHTML = '';
  SHOP.forEach(it => {
    const own = S.own[it.id], lockReq = it.req && !S.own[it.req], cant = S.money < it.p;
    const b = mk(`${it.e} ${it.n} · ₪${it.p.toLocaleString()}<br><span class="small">${own ? '✔ כבר שלך' : lockReq ? '🔒 צריך קודם וילה' : it.d}</span>`, own ? '' : cant || lockReq ? '' : 'gold');
    b.disabled = own || cant || lockReq; b.onclick = () => buy(it, back); ui.appendChild(b);
  });
  ui.appendChild(Object.assign(mk('↩️ חזרה', 'go'), { onclick: back }));
}
function buy(it, back) {
  S.money -= it.p; S.own[it.id] = 1; if (it.id === 'car') S.flags.car = 1; hud(); saveG(); win(); roar(1, .1);
  WD.wHome(lk(), true, S.own); const o = W.o;
  if (['villa', 'pool', 'yacht', 'car'].includes(it.id)) { const base = W.u; let t0 = 0; W.u = (dt, t) => { base(dt, t); t0 += dt; W.c.position.set(1.2 - Math.min(1, t0 / 3) * .4, 1.9 + Math.min(1, t0 / 3) * .8, 3.6 - Math.min(1, t0 / 3) * 1.4); W.c.lookAt(0, 1, -8) } }
  if (it.id === 'watch' || it.id === 'chain') { o.me.userData.sit = false; o.me.position.set(.8, 0, .4); o.me.rotation.y = 0; const base = W.u; W.u = (dt, t) => { base(dt, t); W.c.position.set(.8, 1.6, 1.8); W.c.lookAt(.8, 1.35, .4) } }
  const finish = () => { card(it.e, 'קנייה חדשה!', it.n, `שילמת ₪${it.p.toLocaleString()}. ${it.d}.`); fx(it.fx); cont('מעולה! 😎', () => { WD.wHome(lk(), true, S.own); shop(back) }) };
  if (['villa', 'pool', 'yacht', 'car'].includes(it.id)) return finish();
  if (it.id === 'chef') { WD.wKitchen(lk(), { chef: 1 }); const k = W.o; k.cam = 'chef'; const bu = W.u; W.u = (dt, t) => { bu(dt, t); W.c.position.set(-.2, 1.75, .9); W.c.lookAt(-1.3, 1.15, -1.5) }; overlay('<div class="cap">👨‍🍳 השף הפרטי שלך התחיל לעבוד!</div>' + talkHTML('👨‍🍳', 'השף פייר')); say('״מעכשיו – רק ארוחות של אלופים. סלמון, קינואה וירקות טריים!״', k.chef); setMood('home');
    return tapGame('עזור לשף להקפיץ את המחבת! הקש מהר', 10, 6).then(ok => { onceAt(k.chef, 'happyG', 0, 'phone'); say(ok ? '״וואו! יש לך ידיים של שף!״ 👨‍🍳' : '״השאר לי את המטבח 😅״', k.chef); setTimeout(finish, 1400) }) }
  // unboxing: a gift box in front of him – tap to open, the new thing pops out
  const me = o.me; me.userData.sit = false; me.position.set(.8, 0, 1.05); me.rotation.y = 0; idle(me);
  const box = new THREE.Group(); box.position.set(.8, 0, 1.75); W.s.add(box); const bx = new THREE.Mesh(new THREE.BoxGeometry(.5, .4, .5), new THREE.MeshStandardMaterial({ color: 0xd62828 })); bx.position.y = .2; box.add(bx); const lid = new THREE.Mesh(new THREE.BoxGeometry(.54, .1, .54), new THREE.MeshStandardMaterial({ color: 0xb71c1c })); lid.position.y = .45; box.add(lid); [[.06, .42, .52], [.52, .42, .06]].forEach(([x, y, z]) => { const r = new THREE.Mesh(new THREE.BoxGeometry(x, y, z), new THREE.MeshStandardMaterial({ color: 0xffd400 })); r.position.y = .22; box.add(r) });
  const base = W.u; W.u = (dt, t) => { base(dt, t); W.c.position.set(2.0, 1.55, 3.7); W.c.lookAt(.8, .85, 1.4); box.rotation.y = Math.sin(t * 2) * .05 };
  overlay(`<div class="cap">🎁 החבילה הגיעה!</div>`);
  tapGame('פתח את החבילה! הקש מהר', 8, 6).then(() => { lid.position.y = 1.2; lid.rotation.z = .8; const sp = WD.emojiSprite(it.e, .7); sp.position.set(.8, .5, 1.75); W.s.add(sp); const t0 = performance.now(); const up = () => { const k = Math.min(1, (performance.now() - t0) / 700); sp.position.y = .5 + k * .9; if (k < 1) requestAnimationFrame(up) }; up(); onceAt(me, 'happyG', 0, 'idle'); roar(.8, .1); setTimeout(finish, 1200) });
}
/* social media on the phone */
function phoneEvent(ev, done) {
  if (!W.o.me || W.o.villa === undefined) WD.wHome(lk(), true, S.own);
  W.o.phoneMode = true; const P = ev.post; const fill = [['@goal_tv', '📺', 'סיכום המחזור: כל השערים, כל הדרמה 🔥', 1203], ['@leagueil', '🏆', 'טבלת הליגה אחרי המחזור האחרון 👀', 884], ['@fanzone', '📣', 'מי לדעתכם יהיה מלך השערים העונה?', 432]];
  const postH = (u, av, tx, lk2, hl) => `<div class="post${hl ? ' hl' : ''}"><div class="ph"><span class="pav">${av}</span><b>${u}</b></div><div class="pt">${tx}</div><div class="pl">❤️ <span>${lk2.toLocaleString()}</span> · 💬 תגובות</div></div>`;
  ov.innerHTML = `<div class="phoneui"><div class="pbar">FootyGram</div><div class="pfeed" id="pf">${fill.map(f => postH(...f)).join('')}${postH(P.user, P.av, P.text, P.likes, 1)}<div id="myrep"></div></div><div class="preply"><span id="ptype"></span><i class="caret"></i></div></div>`;
  const pf = $('#pf'); setTimeout(() => { pf.style.transform = `translateY(-${Math.max(0, pf.scrollHeight - pf.parentNode.clientHeight * .78)}px)` }, 600);
  tone(880, .06, 'sine', .05);
  setTimeout(() => {
    choice(ev.ch.map(c => ({ ...c, t: '💬 ' + c.t })), 'מה עונים?', c => {
      ui.innerHTML = '<div class="msg">✍️ מקליד...</div>'; const txt = c.reply || c.t; let i = 0; const pt = $('#ptype');
      const iv = setInterval(() => { if (!pt || !pt.isConnected) return clearInterval(iv); pt.textContent = txt.slice(0, ++i); tone(1400 + Math.random() * 300, .015, 'square', .015); if (i >= txt.length) { clearInterval(iv); setTimeout(send, 400) } }, 55);
      function send() { pt.textContent = ''; $('#myrep').innerHTML = postH('@' + S.look.name + '_' + S.look.num, '⚽', txt, 0, 0); shutter(); const sp = $('#myrep span'); let n = 0; const tgt = c.likes || 2400; const li = setInterval(() => { n = Math.min(tgt, n + Math.ceil(tgt / 25)); if (sp) sp.textContent = n.toLocaleString(); if (n >= tgt) clearInterval(li) }, 60); pf.style.transform = `translateY(-${Math.max(0, pf.scrollHeight - pf.parentNode.clientHeight * .78)}px)`;
        fx(c.e); if (c.set) Object.assign(S.flags, c.set); if (c.news && Math.random() < c.news.p) S.news.push({ day: S.absDay + c.news.d, h: c.news.h, x: c.news.x, e: c.news.e });
        setTimeout(() => btns([{ t: 'לסגור את הטלפון', c: 'go', f: () => { W.o.phoneMode = false; done() } }], c.r), 1300) }
    });
  }, 2400);
}
function night(rec) { setMood('night');
  if (S.own && S.own.pool) rec += 6;
  WD.wBed(lk(), true); W.o.night = true; S.time = 23 * 60; hud();
  const fitDrop = S.today.done.drill ? 0 : -2;
  S.energy = clamp(S.energy + rec + (S.fitness - 50) / 10); S.fitness = clamp(S.fitness + fitDrop); hud();
  overlay(`<div class="cap">🌙 לילה טוב, ${S.look.name}</div>`);
  S.day++; S.absDay++; saveG();
  const nextDay = () => cont(DAYS[S.day] ? `☀️ ליום ${DAYS[S.day].n}${DAYS[S.day].t === 'match' ? ' – יום משחק!' : ''}` : 'הבא', startDay);
  btns([{ t: '💡 לכבות את האור', c: 'go', f: () => { click(); const ls = []; W.s.traverse(l => { if (l.isLight) ls.push([l, l.intensity]) }); W.s.environment = null; if (W.s.background) W.s.background.set(0x02030a); const t0 = performance.now(); const fade = () => { const k = Math.min(1, (performance.now() - t0) / 700); ls.forEach(([l, i0]) => l.intensity = i0 * (1 - k * .85)); if (k < 1) requestAnimationFrame(fade) }; fade(); tone(220, .05); setTimeout(() => { overlay(`<div class="cap">😴 Zzz... לילה טוב, ${S.look.name}</div>`); nextDay() }, 900) } }], 'זמן לישון');
}
function injuredDay() {
  WD.wHome(lk(), false, S.own); overlay('<div class="cap">🩹 פצוע – יום טיפולים</div>');
  btns([{ t: '💆 טיפול אצל הפיזיותרפיסט', c: 'go', f: () => { fx({ energy: 10, morale: -2 }); endInj() } }, { t: '📺 לראות את האימון בשידור', f: () => { fx({ morale: -4, team: 2 }); endInj() } }], `אתה פצוע עוד ${S.injury} משחקים. היום אין אימון בשבילך.`);
  function endInj() { S.today.done.drill = 1; evening() }
}

/* ================= match day ================= */
function matchMorning() { setMood('tense');
  WD.wBed(lk(), false); W.o.night = false; W.o.upT = 1; S.time = 480; hud();
  const opp = TEAMS[nextOpp()];
  overlay(`<div class="cap">🔥 יום משחק! נגד ${opp.n}</div>`); roar(1.2, .08);
  cont('לארוחת בוקר לפני משחק 🍝', () => {
    WD.wKitchen(lk(), S.own || {}); W.o.cam = 'table';
    showNews(dueNews(), () => {
      overlay('<div class="cap">ארוחה לפני משחק – בחר אחת</div>');
      foodPick(FOODS.prematch, 1, sel => { W.o.setFood([sel[0].e]); W.o.eatGo = 1; fx(sel[0].fx); cont('לאוטובוס של הקבוצה 🚌', () => { WD.wBusIn(lk(), 'alon'); overlay('<div class="cap">🚌 בדרך לאצטדיון</div>' + talkHTML('🧢', 'אלון')); say('תרגיש את זה? היום זה היום. בוא ניתן הכל! 💪', W.o.mate); fx({ morale: 3 }); cont('יאללה! 🔥', locker) }) });
    });
  });
}
function locker() { setMood('tense');
  WD.wLocker(lk(), ['alon', 'jimmy', 'dani']); const c = W.o.ppl.coach; W.o.focus = 'coach';
  const sc = S.coach * .5 + S.form * .3 + S.fitness * .2 + (S.flags.promised ? 10 : 0) - (S.flags.skipped ? 10 : 0);
  let st = S.injury > 0 ? 'inj' : S.susp > 0 ? 'susp' : S.energy < 15 ? 'bench' : sc >= 52 ? 'start' : 'bench';
  S.match = { opp: nextOpp(), st, us: 0, them: 0, seg: 0, on: st === 'start', g: 0, a: 0, def: 0, err: 0, yel: 0, red: false, boost: 0, feed: [] };
  const t = { start: `${S.look.name}, אתה פותח בהרכב! תוכיח לי שצדקתי.`, bench: 'אתה מתחיל על הספסל. תהיה מוכן – אולי תיכנס בחצי השני.', inj: 'אתה פצוע. תשב ביציע ותתמוך בחבר׳ה.', susp: 'אתה מורחק המשחק הזה. תצפה מהיציע.' }[st];
  overlay(talkHTML(st === 'start' ? '😀' : '😐', 'המאמן רוני')); say(t, c); expr(c, st === 'start' ? 'happy' : 'neutral');
  if (st === 'start') { fx({ morale: 5 }); win() } else if (st === 'bench') fx({ morale: -5 });
  delete S.flags.promised;
  const speech = S.flags.captain || S.flags.leader;
  cont(speech ? 'לנאום לקבוצה ©️' : 'לעלות למגרש 🏟️', speech ? teamTalk : kickoff);
}
function teamTalk() {
  W.o.focus = 'alon'; overlay(talkHTML('©️', 'אתה – לפני המשחק'));
  say('כל הקבוצה מסתכלת עליך. מה אתה אומר?');
  choice([{ t: '״נלחמים אחד בשביל השני! ביחד!״ ❤️', b: 4, e: { team: 4 } }, { t: '״לחץ גבוה, ונגמור אותם בהתחלה״ 🧠', b: 3, e: { coach: 3 } }, { t: '״אני אנצח את המשחק לבד״ 😎', b: -2, e: { team: -6 } }], '', ch => { S.match.boost += ch.b; fx(ch.e); W.o.dance = ch.b > 3; roar(1, .15); cont('לעלות למגרש 🏟️', kickoff) });
}
let MW = null;
function matchWorld() {
  const M = S.match, opp = TEAMS[M.opp]; WD.wStadium(lk(), opp, S.week % 2 === 0); MW = W.o;
  // ambient players
  const amb = []; const kit = i => i < 4 ? Object.assign({}, TEAMC, { num: [9, 4, 7, 5][i], name: '', skin: SKIN[i % 5], hair: HAIRC[i % 4] }) : { shirt: opp.c, shorts: opp.s2, socks: opp.c, num: 2 + i, name: '', numCol: opp.s2 === 0xffffff ? '#ffffff' : '#111111', skin: SKIN[(i + 2) % 5], hair: HAIRC[i % 4] };
  for (let i = 0; i < 8; i++) { const p = person(kit(i)); p.position.set((Math.random() - .5) * 40, 0, (Math.random() - .5) * 60); W.s.add(p); amb.push({ p, off: new THREE.Vector3((Math.random() - .5) * 14, 0, (Math.random() - .5) * 14) }) }
  if (M.on) { const me = person(lk()); me.position.set(4, 0, 6); W.s.add(me); amb.push({ p: me, off: new THREE.Vector3(3, 0, 4), me: 1 }) }
  const bl = ball(W.s, 0, .11, 0); let tgt = new THREE.Vector3(), tt = 0;
  W.o.amb = amb; W.o.ball = bl;
  W.o.tick = W.o.ambTick = (dt, t) => {
    if (W.o.moment) return;
    tt -= dt; if (tt < 0) { tt = 1.2 + Math.random() * 1.6; tgt.set((Math.random() - .5) * 50, .11, (Math.random() - .5) * 80) }
    bl.position.lerp(tgt, Math.min(1, dt * .9)); bl.rotation.x += dt * 5;
    amb.forEach(a => { const p = a.p, d = bl.position.clone().add(a.off).sub(p.position); d.y = 0; const L = d.length(); if (L > 1.5) { d.normalize(); p.position.addScaledVector(d, Math.min(L, 5.5 * dt)); p.rotation.y = Math.atan2(d.x, d.z); runA(p, .9) } else idle(p) });
    W.c.position.set(44, 17, bl.position.z * .8); W.c.lookAt(bl.position.x * .5, 0, bl.position.z);
  };
}
function sbHTML() { const M = S.match, o = TEAMS[M.opp]; const col = c => '#' + new THREE.Color(c).getHexString(); return `<div class="sb"><span style="background:${col(TEAMS[0].c)}">${TEAMS[0].n}</span><span class="sc">${M.them} - ${M.us}</span><span style="background:${col(o.c)};color:${o.s2 === 0x111111 ? '#111' : '#fff'}">${o.n}</span><span class="mn">${M.seg * 15}'</span></div>` }
function feed(t) { narr(t, { queue: 1, rate: 1.12 }); S.match.feed.unshift(t); S.match.feed = S.match.feed.slice(0, 3); drawMatchOv() }
function drawMatchOv() { overlay(sbHTML() + `<div class="feed">${S.match.feed.map(f => `<div>${f}</div>`).join('')}</div>`) }
function kickoff() { setMood('match');
  const M = S.match;
  // plan my moments
  const segs = M.st === 'start' ? shuffle([1, 2, 3, 4, 5, 6]).slice(0, 4).sort() : M.st === 'bench' ? [5, 6] : [];
  M.mom = segs; matchWorld(); whistle(); roar(2, .25); MW.celebrate = 2;
  M.feed = [M.st === 'start' ? '⚽ שריקת פתיחה! אתה על המגרש' : M.st === 'bench' ? '🪑 אתה על הספסל' : '🎟️ אתה צופה מהיציע']; drawMatchOv();
  btns([{ t: '▶ להתחיל', c: 'go big', f: nextSeg }], 'ההתקפות שלך יגיעו במהלך המשחק – תהיה מוכן!');
}
async function nextSeg() {
  const M = S.match; if (M.seg >= 6) return fullTime();
  M.seg++; ui.innerHTML = '<div class="msg">⏱️ המשחק בעיצומו...</div>'; drawMatchOv();
  if (M.st === 'bench' && M.seg === 5 && !M.on) { if (S.coach >= 30 || M.us < M.them) { await subScene(); M.on = true; feed('🔁 חילוף! אתה נכנס למגרש'); roar(1, .2) } else { M.mom = []; feed('🪑 המאמן לא מכניס אותך...') } }
  if (M.on) { S.energy = clamp(S.energy - 4); hud() }
  if (M.on && S.flags.hiddenInjury && Math.random() < .3) { S.flags.hiddenInjury = 0; M.on = false; M.mom = []; S.injury = 2; fail(); feed('🤕 נקרעת בירך האחורית! יוצא מהמגרש'); bigText('פציעה! 🤕', '#ff6b6b'); fx({ morale: -10, coach: -5, money: -2500 }); await wait(1500) }
  await wait(900);
  const ourStr = TEAMS[0].str + (S.team - 50) / 4 + (S.morale - 50) / 10 + M.boost + (M.on ? (S.form - 50) / 8 + (S.fitness - 50) / 12 : 0) - (M.red ? 7 : 0);
  const oppStr = TEAMS[M.opp].str + (S.week % 2 ? 0 : 1.5);
  const mine = M.on && M.mom.includes(M.seg);
  const pU = .14 * Math.pow(ourStr / oppStr, 3) * (mine ? .5 : 1), pT = .14 * Math.pow(oppStr / ourStr, 3);
  for (let k = 0; k < 2; k++) {
    if (Math.random() < pU) { M.us++; MW.celebrate = 2.5; roar(2, .3); bigText('גוווול! ⚽', '#ffe000'); feed(`⚽ ${M.seg * 15 - 10 + k * 5}' גול ל${TEAMS[0].n}! ${rnd(["ג'ימי", 'יוסי', 'אלון', 'מוחמד'])} הבקיע`); await wait(1700) }
    if (Math.random() < pT) { M.them++; fail(); bigText('גול ליריבה 😩', '#ff6b6b'); feed(`😩 ${M.seg * 15 - 8 + k * 5}' גול ל${TEAMS[M.opp].n}`); await wait(1700) }
  }
  if (mine) { const r = Math.random(); const type = (S.flags.provoked && !M.provDone) ? 'decision' : r < .55 ? 'attack' : r < .8 ? 'defend' : 'decision'; return startMoment(type) }
  btns([{ t: M.seg < 6 ? `▶ להמשיך (דקה ${M.seg * 15 + 15})` : '🏁 שריקת סיום', c: 'go', f: nextSeg }], M.seg === 3 ? 'מחצית! ☕' : '');
}
function subScene() {
  return new Promise(res => {
    const o = W.o; o.moment = 'sub'; o.amb.forEach(a => a.p.visible = false); o.ball.visible = false;
    const dug = new THREE.Group(); dug.position.set(38.5, 0, 0); W.s.add(dug); (o.tmp = o.tmp || []).push(dug);
    const m1 = new THREE.MeshStandardMaterial({ color: 0x1d3557 }), gl = new THREE.MeshStandardMaterial({ color: 0xaaddff, transparent: true, opacity: .35 });
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, .08, 6), gl); roof.position.set(.2, 2.3, 0); dug.add(roof); const bk = new THREE.Mesh(new THREE.BoxGeometry(.1, 2.3, 6), gl); bk.position.set(1, 1.15, 0); dug.add(bk);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(.6, .45, 5.6), m1); bench.position.set(.5, .22, 0); dug.add(bench);
    const me = spawn(o, lk(), 38.8, -.6, -PI / 2); me.userData.sit = true; me.position.y = WD.sitY(.46);
    const sub2 = spawn(o, Object.assign({}, TEAMC, { num: 14, name: '', skin: SKIN[2] }), 38.8, 1.2, -PI / 2); sub2.userData.sit = true; sub2.position.y = WD.sitY(.46);
    const coach = spawn(o, { kind: 'coach', capHat: 0x111111 }, 37, -1.6, PI / 2);
    const off = spawn(o, { kind: 'casual', tint: 0xf5c400, pantsTint: 0x111111, skin: SKIN[1] }, 36.2, 1.6, -PI / 2);
    const board = new THREE.Mesh(new THREE.BoxGeometry(.06, .5, .8), new THREE.MeshStandardMaterial({ map: ctex(160, 100, g => { g.fillStyle = '#111'; g.fillRect(0, 0, 160, 100); g.font = 'bold 38px Arial'; g.fillStyle = '#ff3b3b'; g.fillText('9', 18, 62); g.fillStyle = '#fff'; g.fillText('⇄', 64, 62); g.fillStyle = '#3bff6b'; g.fillText(String(S.look.num), 104, 62) }), emissive: 0xffffff, emissiveIntensity: .4 }));
    board.material.emissiveMap = board.material.map; W.s.add(board); o.tmp.push(board);
    const outP = spawn(o, Object.assign({}, TEAMC, { num: 9, name: '', skin: SKIN[4] }), 22, 0, 3, PI / 2);
    overlay(sbHTML() + talkHTML('🧑‍🏫', 'המאמן רוני')); say(`${S.look.name}! תתחמם – אתה נכנס! תעשה את מה שאתה יודע.`, coach, 3);
    let T = 0;
    o.tick = (dt, t) => {
      T += dt;
      if (T > 2.2 && me.userData.sit) { me.userData.sit = false; me.position.y = 0; me.position.x = 37.6 }
      if (T > 2.2 && T < 3.6) { play(me, 'run', .2, .8); me.rotation.y = -PI / 2; me.position.x = Math.max(36.6, me.position.x - dt * 1.4) }
      if (T > 3.6 && T < 5.5) { idle(me); me.rotation.y = -PI / 2 }
      const bh = T > 3 ? Math.min(1, (T - 3) / .5) : 0; const hp = off.userData.b.RightHand.getWorldPosition(new THREE.Vector3()); board.position.set(hp.x - .05, 1.2 + bh * 1.1, hp.z); board.rotation.y = 0;
      if (T > 3) bend(off, { RightArm: [2.4 * bh, 0, 0] });
      if (T < 5) { walkA(outP, 1); outP.position.x = Math.min(35.8, outP.position.x + dt * 3.2); outP.rotation.y = PI / 2 } else if (T < 6.2) { idle(outP); bend(outP, { RightArm: [2.3, 0, 0] }); bend(me, { RightArm: [2.3, 0, 0] }); if (!o.hf) { o.hf = 1; tone(1200, .05); roar(1, .15) } } else { walkA(outP); outP.rotation.y = PI / 2; outP.position.x += dt * 1.5 }
      if (T > 6.2) { runA(me, 1.2); me.rotation.y = -PI / 2; me.position.x -= dt * 5.5 }
      if (T > 6.2 && !o.subTxt) { o.subTxt = 1; bigText('🔁 חילוף!', '#7cff7c') }
      const cx = T < 6 ? 31 : 31 - (T - 6) * 4; W.c.position.set(cx, 2.8, 7); W.c.lookAt(cx + 5.5, 1.2, 0);
      if (T > 9) { o.tick = null; o.hf = 0; o.subTxt = 0; o.moment = null; cleanup(); drawMatchOv(); res() }
    };
  });
}
function startMoment(type) {
  const M = S.match; bigText(type === 'attack' ? 'ההתקפה שלך! ⚡' : type === 'defend' ? 'תעצור אותו! 🛡️' : 'רגע מכריע! ⚠️', '#ffe000', 1200); tone(880, .1, 'triangle', .1);
  setTimeout(() => { if (type === 'attack') attackMoment(); else if (type === 'defend') defendMoment(); else decisionMoment() }, 1000);
}
function momentDone(txt) {
  const M = S.match; if (!W.o.amb) matchWorld(); else { W.o.moment = null; cleanup() }
  drawMatchOv(); if (txt) feed(txt);
  btns([{ t: M.seg < 6 ? `▶ להמשיך (דקה ${M.seg * 15 + 15})` : '🏁 שריקת סיום', c: 'go', f: nextSeg }]);
}
function cleanup() { const o = W.o; (o.tmp || []).forEach(p => { W.s.remove(p); const i = W.chars.indexOf(p); if (i >= 0) W.chars.splice(i, 1) }); o.tmp = []; o.amb.forEach(a => a.p.visible = true); o.ball.visible = true; o.tick = o.ambTick }
function spawn(o, look, x, z, ry = 0) { const p = person(look); p.position.set(x, 0, z); p.rotation.y = ry; W.s.add(p); (o.tmp = o.tmp || []).push(p); return p }
function oppKit(opp, i, gk) { return gk ? { shirt: 0x222222, shorts: 0x222222, socks: 0x222222, gloves: 0xffd400, num: 1, name: '', skin: SKIN[(i + 1) % 5], hair: HAIRC[i % 4] } : { shirt: opp.c, shorts: opp.s2, socks: opp.c, num: 3 + i, name: '', numCol: opp.s2 === 0xffffff ? '#ffffff' : '#111111', skin: SKIN[(i + 3) % 5], hair: HAIRC[(i + 1) % 4] } }
function ctrlUI(buttons) {
  ui.innerHTML = ''; const c = document.createElement('div'); c.className = 'ctrl'; ui.appendChild(c); joystick(c);
  const a = document.createElement('div'); a.className = 'acts'; c.appendChild(a); const out = {};
  buttons.forEach(b => { const e = mk(b.t, b.c); e.id = b.id; a.appendChild(e); out[b.id] = e }); return out;
}
function attackMoment() {
  const M = S.match, o = W.o, opp = TEAMS[M.opp]; o.moment = 'attack'; o.amb.forEach(a => a.p.visible = false); o.ball.visible = false;
  const x0 = (Math.random() - .5) * 18;
  const me = spawn(o, lk(), x0, -24, PI);
  const mateId = rnd(['jimmy', 'yossi']); const mate = spawn(o, Object.assign({}, TEAMC, { num: mateId === 'jimmy' ? 9 : 7, name: '', skin: SKIN[mateId === 'jimmy' ? 3 : 0], hair: HAIRC[mateId === 'jimmy' ? 0 : 3] }), x0 > 0 ? x0 - 10 : x0 + 10, -28, PI);
  const nd = 2 + (opp.str >= 74 ? 1 : 0); const defs = [];
  for (let i = 0; i < nd; i++) { const d = spawn(o, oppKit(opp, i), x0 + (i - 1) * 3.5, -33 - i * 3, 0); defs.push(d) }
  const gk = spawn(o, oppKit(opp, 0, 1), 0, -51.6, 0); play(gk, 'gk');
  const bl = ball(W.s, x0, .11, -24.6); o.tmp.push(bl);
  const face = new THREE.Vector3(0, 0, -1); const mt = new THREE.Vector3(x0 > 0 ? -4.5 : 4.5, 0, -43);
  let st = 'have', tl = 12, charge = -1, bv = new THREE.Vector3(), out = '', endT = 0, gkT = 0, passT = 0, react = 1;
  overlay(sbHTML() + '<div class="cap" style="top:44px">⚡ התקפה! כדרר, בעט או מסור</div><div class="timer" id="tm" style="top:76px">12</div><div class="power" id="pw" style="display:none"><i id="pwi"></i></div>');
  const B2 = ctrlUI([{ id: 'shoot', t: '⚽ בעיטה (החזק)', c: 'go' }, { id: 'pass', t: `↪️ מסירה ל${mateId === 'jimmy' ? "ג'ימי" : 'יוסי'}`, c: '' }]);
  B2.shoot.onpointerdown = e => { e.preventDefault(); if (st !== 'have') return; charge = 0; $('#pw').style.display = 'block' };
  const rel = e => { if (charge < 0 || st !== 'have') return; shoot(Math.min(1, charge)); charge = -1; $('#pw').style.display = 'none' };
  B2.shoot.onpointerup = rel; B2.shoot.onpointerleave = rel; B2.shoot.onpointercancel = rel; B2.shoot.oncontextmenu = e => e.preventDefault();
  B2.pass.onclick = () => { if (st !== 'have') return; passBall() };
  const kickAnim = () => onceAt(me, 'kick', .3, 'idle', 1.2);
  function shoot(p) {
    st = 'shot'; kickAnim(); tone(160, .12, 'triangle', .12);
    let ax; if (face.z > -.25) ax = bl.position.x + (Math.random() - .5) * 18; else { const s = (-52.5 - bl.position.z) / face.z; ax = bl.position.x + face.x * s }
    const dist = Math.abs(-52.5 - bl.position.z); ax += (Math.random() - .5) * ((100 - S.form) / 40 + (p > .9 ? 2.4 : 0) + dist / 25);
    const dir = new THREE.Vector3(ax - bl.position.x, 0, -52.5 - bl.position.z).normalize(); const hs = 14 + 16 * p;
    bv.copy(dir).multiplyScalar(hs); bv.y = 1.2 + 7.2 * p - dist / 40; o.shotP = p; gkT = 0; o.fly = 0;
  }
  function passBall() { st = 'pass'; kickAnim(); tone(300, .08, 'triangle', .1); passT = 0; const blocked = defs.some(d => distSeg(d.position, bl.position, mate.position) < 1.1); o.passBlocked = blocked; bv.copy(mate.position).sub(bl.position).setY(0).normalize().multiplyScalar(17) }
  function distSeg(p, a, b) { const ab = b.clone().sub(a).setY(0), ap = p.clone().sub(a).setY(0); const t = Math.max(0, Math.min(1, ap.dot(ab) / ab.lengthSq())); return ap.sub(ab.multiplyScalar(t)).length() }
  function finish(res, txt) {
    if (st === 'end') return; st = 'end'; out = res; endT = 0; $('#pw') && ($('#pw').style.display = 'none');
    if (res === 'goal' || res === 'assist') { M.us++; if (res === 'goal') { M.g++; S.goals++ } else { M.a++; S.assists++ } o.celebrate = 3; roar(2.2, .35); win(); bigText(res === 'goal' ? 'גוווול!!! ⚽🔥' : 'גול! בישול שלך 🅰️', '#ffe000', 2000); me.userData.cel = S.flags.dance ? rnd(['dance', 'breakdance']) : rnd(CELEB);
      if (res === 'goal' && S.flags.dance) feed('🕺 ריקוד הגול עם ג׳ימי – הקהל משתגע!') }
    else { fail(); expr(me, 'sad'); bigText(txt, '#fff', 1500); M.err += res === 'lost' ? 1 : 0 }
    setTimeout(() => { input.x = input.y = 0; momentDone(res === 'goal' ? `⚽ ${M.seg * 15 - 4}' גול של ${S.look.name}!` : res === 'assist' ? `🅰️ ${M.seg * 15 - 4}' בישול של ${S.look.name}` : '❌ ' + txt) }, 2400);
  }
  const iv = setInterval(() => { if (W.o !== o || st === 'end') return clearInterval(iv); if (st !== 'have') return; tl--; const e = $('#tm'); if (e) e.textContent = tl; if (tl <= 0) finish('lost', 'ההגנה התארגנה – הכדור אבד') }, 1000);
  o.tick = (dt, t) => {
    if (o.moment !== 'attack') return; react -= dt;
    if (charge >= 0) { charge += dt * 1.1; $('#pwi').style.width = Math.min(100, charge * 100) + '%'; if (charge > 1.15) rel() }
    const v = readMove(); const sp = 6.8 * (.62 + S.energy / 300 + S.fitness / 400) * (st === 'have' ? .92 : 1);
    if (st === 'have' || st === 'pass' || st === 'shot') { if (v.m > .1 && st !== 'end') { me.position.x += v.x * sp * dt; me.position.z += v.y * sp * dt; if (st === 'have') face.set(v.x, 0, v.y).normalize(); turnTo(me, Math.atan2(v.x, v.y), dt, 12); if (me.userData.name !== 'kick') runA(me, .8 + v.m * .5) } else if (me.userData.name !== 'kick') idle(me) }
    me.position.x = Math.max(-33, Math.min(33, me.position.x)); me.position.z = Math.max(-52, Math.min(-8, me.position.z));
    if (st === 'have') { bl.position.set(me.position.x + face.x * .55, .11, me.position.z + face.z * .55); bl.rotation.x -= dt * 8 * v.m }
    // defenders
    defs.forEach((d, i) => {
      let tg; if (i === 2) tg = new THREE.Vector3(me.position.x * .6, 0, Math.max(me.position.z - 7, -48)); else tg = bl.position.clone().add(new THREE.Vector3(v.x, 0, v.y).multiplyScalar(i ? 1.2 : .5));
      const dd = tg.sub(d.position).setY(0); const L = dd.length(); const ds = react > 0 ? 1.2 : (4.3 + (opp.str - 65) * .06 + (i === 0 ? .3 : 0)) * (st === 'have' ? 1 : .5);
      if (L > .3) { dd.normalize(); d.position.addScaledVector(dd, Math.min(L, ds * dt)); d.rotation.y = Math.atan2(dd.x, dd.z); runA(d, .9) } else idle(d);
      if (st === 'have' && d.position.distanceTo(bl.position) < .55) { finish('lost', 'איבדת את הכדור! 😩') }
    });
    // mate run
    const md = mt.clone().sub(mate.position).setY(0); if (md.length() > .3 && st !== 'end') { md.normalize(); mate.position.addScaledVector(md, 5 * dt); mate.rotation.y = Math.atan2(md.x, md.z); runA(mate) } else idle(mate);
    // gk
    let gx = (st === 'shot' || st === 'mshot') ? bl.position.x + bv.x * (bl.position.z + 52.5) / Math.max(1, -bv.z) : bl.position.x * .3; gx = Math.max(-3.3, Math.min(3.3, gx));
    gkT += dt; const gsp = (st === 'shot' || st === 'mshot') && gkT < .18 ? 0 : 5;
    gk.position.x += Math.max(-gsp * dt, Math.min(gsp * dt, gx - gk.position.x));
    // ball flight
    if (st === 'shot' || st === 'mshot') {
      o.fly = (o.fly || 0) + dt; bv.y -= 9.8 * dt; bl.position.addScaledVector(bv, dt); bl.rotation.x -= dt * 14; if (bl.position.y < .11) { bl.position.y = .11; if (bv.y < -1.2) { bv.y = -bv.y * .45; bv.x *= .9; bv.z *= .9 } else { bv.y = 0; bv.x *= 1 - dt * .35; bv.z *= 1 - dt * .35 } }
      if (o.fly > 4.5 || Math.hypot(bv.x, bv.z) < .6) { o.fly = 0; return finish('save', 'השוער אסף את הכדור 🧤') }
      if (bl.position.z <= -52.4) {
        const x = bl.position.x, y = bl.position.y, inG = Math.abs(x) < 3.6 && y < 2.4;
        if (!inG) return finish('miss', y >= 2.4 ? 'מעל המשקוף! 😬' : 'החטאה – החוצה');
        const reach = 1.05 + (y < 1.9 ? .75 : .25), p = o.shotP ?? .6;
        const saveP = Math.abs(gk.position.x - x) < reach ? (.85 - p * .3 - (st === 'mshot' ? .1 : 0)) : .05;
        if (Math.random() < saveP) { gk.rotation.z = (x - gk.position.x) > 0 ? -.9 : .9; bv.set((Math.random() - .5) * 8, 3, 9); bl.position.z = -52; return finish('save', 'השוער הדף! 🧤') }
        bv.multiplyScalar(.2); return finish(st === 'mshot' ? 'assist' : 'goal');
      }
    }
    if (st === 'pass') {
      passT += dt; bl.position.addScaledVector(bv, dt);
      if (o.passBlocked && passT > .25) { const d = defs.reduce((a, b) => a.position.distanceTo(bl.position) < b.position.distanceTo(bl.position) ? a : b); bl.position.copy(d.position).setY(.11); return finish('lost', 'המסירה נחטפה! 😖') }
      if (bl.position.distanceTo(mate.position) < .8) { st = 'mrecv'; setTimeout(() => { if (st !== 'mrecv') return; const sx = (Math.random() - .5) * 6.4; const dir = new THREE.Vector3(sx - mate.position.x, 0, -52.5 - mate.position.z).normalize(); bv.copy(dir).multiplyScalar(22); bv.y = 2.5; o.shotP = .55 + (S.team - 50) / 200; st = 'mshot'; gkT = 0; o.fly = 0 }, 450) }
    }
    if (st === 'mrecv') { bl.position.set(mate.position.x, .11, mate.position.z - .5) }
    if (st === 'end') { endT += dt; if (out === 'goal' || out === 'assist') { play(me, me.userData.cel || 'jump'); me.rotation.y = 0 } else idle(me) }
    // camera
    const cz = Math.max(me.position.z, -44); W.c.position.lerp(new THREE.Vector3(me.position.x * .75, 7.5, cz + 10.5), Math.min(1, dt * 4)); W.c.lookAt(me.position.x * .55, 0, cz - 9);
    MW.sun.position.set(me.position.x + 12, 30, me.position.z + 14); MW.sun.target.position.set(me.position.x, me.position.y, me.position.z);
  };
}
function defendMoment() {
  const M = S.match, o = W.o, opp = TEAMS[M.opp]; o.moment = 'defend'; o.amb.forEach(a => a.p.visible = false); o.ball.visible = false;
  const xa = (Math.random() - .5) * 16;
  const att = spawn(o, oppKit(opp, 1), xa, 18, 0); const me = spawn(o, lk(), xa + (Math.random() < .5 ? -7 : 7), 27, PI);
  const gk = spawn(o, { shirt: 0x2a9d4b, socks: 0x2a9d4b, shorts: 0x111111, gloves: 0xff7a00, num: 1, name: 'דני', skin: SKIN[1], hair: HAIRC[4] }, 0, 51.6, PI);
  const bl = ball(W.s, xa, .11, 18.6); o.tmp.push(bl);
  let st = 'run', tl = 14, cd = 0, weave = Math.random() * 6;
  overlay(sbHTML() + '<div class="cap" style="top:44px">🛡️ החלוץ שלהם פורץ! התקרב ותתקל מלפנים</div><div class="timer" id="tm" style="top:76px">14</div>');
  const B2 = ctrlUI([{ id: 'tk', t: '🦶 תיקול!', c: 'bad' }]);
  B2.tk.onclick = () => {
    if (st !== 'run' || cd > 0) return; cd = .9; const d = me.position.distanceTo(att.position); onceAt(me, 'tackle', .35, 'idle', 1.3);
    if (d > 1.7) { tone(200, .1); return pop('רחוק מדי!', '#ffcc33') }
    const front = me.position.z > att.position.z - .2; const pr = front ? .72 + S.form / 400 : .3;
    if (Math.random() < pr) { st = 'won'; M.def++; win(); roar(1.2, .2); bigText('חטיפה מושלמת! 🛡️', '#7cff7c'); expr(me, 'happy'); fx({ coach: 2 }); end('🛡️ חטיפה מצוינת של ' + S.look.name) }
    else if (!front && Math.random() < .55) {
      M.yel++; whistle(); if (M.yel >= 2) { M.red = true; S.flags.redCard = 1; S.susp = 1; M.on = false; M.mom = []; bigText('🟥 כרטיס אדום!', '#ff3030', 2200); fx({ coach: -10, team: -5, money: -3000 }); st = 'foul'; end('🟥 הורחקת!') }
      else { bigText('🟨 כרטיס צהוב', '#ffe000'); fx({ coach: -2 }); st = 'foul'; end('🟨 צהוב ל' + S.look.name) }
    } else { tone(150, .2, 'sawtooth'); pop('פספסת! הוא עבר אותך', '#ff6b6b'); M.err++ }
  };
  const iv = setInterval(() => { if (W.o !== o || st !== 'run') return clearInterval(iv); tl--; const e = $('#tm'); if (e) e.textContent = tl; if (tl <= 0) { st = 'cont'; fx({ coach: 1 }); end('🛡️ הצלחת לעכב אותו – ההגנה התארגנה') } }, 1000);
  function end(t) { input.x = input.y = 0; setTimeout(() => momentDone(t), 2200) }
  o.tick = (dt, t) => {
    if (o.moment !== 'defend') return; cd -= dt;
    const v = readMove(); const sp = 7.2 * (.62 + S.energy / 300 + S.fitness / 400);
    if (v.m > .1 && st === 'run') { me.position.x -= v.x * sp * dt; me.position.z -= v.y * sp * dt; turnTo(me, Math.atan2(-v.x, -v.y), dt, 12); runA(me, .8 + v.m * .5) } else if (me.userData.name !== 'tackle') idle(me);
    if (st === 'run') {
      const away = me.position.distanceTo(att.position) < 3 && me.position.z > att.position.z ? Math.sign(att.position.x - me.position.x || 1) * 5 : 0;
      const tg = new THREE.Vector3(Math.sin(t * 1.1 + weave) * 7 + away, 0, att.position.z + 8).sub(att.position).setY(0).normalize();
      const as = 5.3 + (opp.str - 65) * .06; att.position.addScaledVector(tg, as * dt); att.rotation.y = Math.atan2(tg.x, tg.z); runA(att, 1);
      bl.position.set(att.position.x + tg.x * .55, .11, att.position.z + tg.z * .55); bl.rotation.x += dt * 8;
      if (att.position.z > 37) {
        st = 'shot'; const pressure = me.position.distanceTo(att.position) < 2.6; const gp = .5 - (pressure ? .25 : 0) + (opp.str - 70) / 100;
        const goal = Math.random() < gp; const sx = goal ? (Math.random() < .5 ? -2.8 : 2.8) : 0;
        o.shot = { t: 0, from: bl.position.clone(), to: new THREE.Vector3(sx, goal ? 1.2 : .9, 52.6), goal };
        if (goal) { M.them++; setTimeout(() => { fail(); bigText('גול ליריבה 😩', '#ff6b6b') }, 450); end(`😩 גול ל${opp.n}`) } else { setTimeout(() => { win(); bigText('דני הציל! 🧤', '#7cff7c') }, 450); end('🧤 דני הציל אחרי הלחץ שלך') }
      }
    } else idle(att);
    if (o.shot) { const s = o.shot; s.t += dt * 2.2; const k = Math.min(1, s.t); bl.position.lerpVectors(s.from, s.to, k); bl.position.y += Math.sin(k * PI) * .6; gk.position.x += ((s.goal ? -s.to.x * .4 : s.to.x) - gk.position.x) * Math.min(1, dt * 4); if (!s.goal) bend(gk, { LeftArm: [2, 0, 0], RightArm: [-(-2), 0, 0] }) }
    if (st === 'won') { bl.position.set(me.position.x, .11, me.position.z - .5); bend(me, { LeftArm: [2.2, 0, 0], RightArm: [-(-2.2), 0, 0] }) }
    W.c.position.lerp(new THREE.Vector3(me.position.x * .7, 8, Math.min(me.position.z, 46) - 9.5), Math.min(1, dt * 4)); W.c.lookAt(me.position.x * .5, me.position.y, me.position.z + 8);
    MW.sun.position.set(me.position.x + 12, 30, me.position.z + 14); MW.sun.target.position.set(me.position.x, me.position.y, me.position.z);
  };
}
function decisionMoment() {
  const M = S.match, opp = TEAMS[M.opp]; const r = Math.random();
  W.o.moment = 'decision';
  if (S.flags.provoked && !M.provDone) {
    M.provDone = 1; card('😈', 'הבלם של ' + opp.n, 'דחיפה ועלבון!', 'הבלם שהתגרה בך ברשת דוחף אותך מאחור ולוחש: ״אמרתי לך שלא תיגע בכדור 🤡״');
    return choice([{ t: '😤 לדחוף אותו בחזרה', k: 'push' }, { t: '🧊 להתעלם ולחייך', k: 'calm' }, { t: '😂 למחוא לו כפיים', k: 'clap' }], '', c => {
      if (c.k === 'push') { if (Math.random() < .35) { M.red = true; S.susp = 1; S.flags.redCard = 1; M.on = false; M.mom = []; whistle(); fx({ coach: -14, team: -6, money: -3000 }); W.o.moment = null; return momentDone('🟥 אדום ישיר! הורחקת') } fx({ fans: 4, coach: -3 }); M.yel++; return momentDone('🟨 שניכם קיבלתם צהוב') }
      if (c.k === 'calm') { fx({ coach: 4, form: 2 }); M.boost += 1; return momentDone('🧊 קר רוח. המאמן מחא כפיים') }
      fx({ fans: 6, team: 3 }); M.boost += 1.5; return momentDone('😂 הקהל צוחק – הבלם איבד ריכוז');
    });
  }
  if (r < .4) {
    card('⚖️', 'השופט', 'פנדל ל' + TEAMS[0].n + '!', S.flags.penTaker ? 'אתה הבועט הקבוע. כל האצטדיון מחזיק את הנשימה.' : 'אלון לוקח את הכדור. אתה רוצה לבעוט במקומו?');
    const take = () => kickSeries({ n: 1, kind: 'pen', stadium: 1, night: S.week % 2 === 0, gkShirt: 0x222222, pressure: 1, title: 'פנדל!' }, g => { if (g) { M.us++; M.g++; S.goals++ } matchWorld(); bigText(g ? 'גוווול!!! ⚽' : 'החמצה... 😩', g ? '#ffe000' : '#ff6b6b'); if (g) { MW.celebrate = 3; roar(2.2, .35) } momentDone(g ? `⚽ ${M.seg * 15 - 3}' פנדל – גול של ${S.look.name}!` : '❌ החמצת פנדל') });
    if (S.flags.penTaker) return cont('לגשת לנקודה ⚽', take);
    return choice([{ t: '😤 ״אני בועט!״ (לוקח לו את הכדור)', k: 1 }, { t: '🤝 אלון בועט', k: 0 }], '', c => { if (c.k) { fx({ coach: -4, team: -3 }); take() } else { const g = Math.random() < .72; if (g) M.us++; W.o.moment = null; fx({ team: 2 }); if (g) { MW.celebrate = 3; roar(2, .3) } momentDone(g ? '⚽ אלון כובש מהנקודה!' : '❌ אלון החמיץ את הפנדל') } });
  }
  if (r < .75) {
    card('🎯', 'בעיטה חופשית', 'מרחק 20 מטר מהשער', 'בעיטה חופשית מצוינת. מי בועט?');
    return choice([{ t: '⚽ אני!', k: 1 }, { t: 'יוסי (המומחה)', k: 0 }], '', c => {
      if (c.k) return kickSeries({ n: 1, kind: 'fk', stadium: 1, night: S.week % 2 === 0, gkShirt: opp.c, hard: 1, pressure: 1, title: 'בעיטה חופשית' }, g => { if (g) { M.us++; M.g++; S.goals++ } matchWorld(); if (g) { MW.celebrate = 3; roar(2.2, .35); bigText('גול מבעיטה חופשית!!! 🚀', '#ffe000', 2000) } momentDone(g ? `🚀 גול מבעיטה חופשית של ${S.look.name}!` : '❌ הבעיטה החופשית לא נכנסה') });
      const g = Math.random() < .25; if (g) { M.us++; MW.celebrate = 3; roar() } W.o.moment = null; momentDone(g ? '🚀 יוסי מבקיע מבעיטה חופשית!' : 'הבעיטה של יוסי בחומה');
    });
  }
  if (S.energy < 35) {
    card('🥵', 'הגוף שלך', 'אתה גמור', 'הרגליים כבדות. אתה בקושי רץ. מה עושים?');
    return choice([{ t: '🙋 לבקש חילוף', k: 0 }, { t: '💪 להמשיך עד הסוף', k: 1 }], '', c => { W.o.moment = null; if (!c.k) { M.on = false; M.mom = []; fx({ coach: 3 }); return momentDone('🔁 ' + S.look.name + ' יוצא בחילוף') } if (Math.random() < .25) { S.injury = 1; M.on = false; M.mom = []; fx({ morale: -6 }); return momentDone('🤕 נמתחה לך השריר – יוצא') } fx({ fans: 3, team: 2 }); momentDone('💪 ממשיך להילחם!') });
  }
  card('🗣️', 'השופט', 'החלטה שנויה במחלוקת', 'השופט שורק פאול נגדכם. השחקנים מסתכלים עליך.');
  choice([{ t: '🗣️ להתווכח עם השופט', k: 0 }, { t: '👏 להרגיע את החברים', k: 1 }], '', c => { W.o.moment = null; if (!c.k) { M.yel++; fx({ coach: -3 }); if (M.yel >= 2) { M.red = true; S.susp = 1; M.on = false; M.mom = []; return momentDone('🟥 צהוב שני – הורחקת!') } return momentDone('🟨 צהוב על ויכוח') } fx({ team: 4, coach: 3 }); M.boost += 1; momentDone('👏 הרגעת את כולם – מנהיג אמיתי') });
}
function simOthers(round) {
  S.fx[round].forEach(([a, b]) => { if (a === 0 || b === 0) return; const sa = TEAMS[a].str + 1.5, sb = TEAMS[b].str; let ga = 0, gb = 0; for (let k = 0; k < 6; k++) { if (Math.random() < .2 * Math.pow(sa / sb, 3)) ga++; if (Math.random() < .2 * Math.pow(sb / sa, 3)) gb++ } rec(a, b, ga, gb) });
}
function rec(a, b, ga, gb) { const A = S.table[a], Bt = S.table[b]; A.p++; Bt.p++; A.gf += ga; A.ga += gb; Bt.gf += gb; Bt.ga += ga; if (ga > gb) { A.w++; A.pts += 3; Bt.l++ } else if (ga < gb) { Bt.w++; Bt.pts += 3; A.l++ } else { A.d++; Bt.d++; A.pts++; Bt.pts++ } }
function fullTime() {
  const M = S.match; whistle(); const res = M.us > M.them ? 'win' : M.us < M.them ? 'loss' : 'draw';
  rec(0, M.opp, M.us, M.them); simOthers(S.week - 1);
  S.results.push({ w: S.week, opp: M.opp, us: M.us, them: M.them });
  if (res === 'win') { S.wins++; fx({ morale: 8, fans: 6, coach: 4 }); MW.celebrate = 4; roar(3, .35) } else if (res === 'loss') { S.losses++; fx({ morale: -8, fans: -4 }) } else { S.draws++; fx({ morale: 1 }) }
  let rating = null;
  if (M.st === 'start' || (M.st === 'bench' && M.on) || M.g || M.a || M.def) { rating = Math.max(3, Math.min(10, 6 + M.g * 1.3 + M.a * .9 + M.def * .5 - M.err * .4 + (res === 'win' ? .5 : res === 'loss' ? -.4 : 0) - (M.red ? 2 : 0) + (S.form - 50) / 50)); rating = Math.round(rating * 10) / 10; S.ratings.push(rating); S.apps++; fx({ form: Math.round((rating - 6) * 3) }) }
  M.res = res; M.rating = rating;
  const mom = rating && rating >= 8.3;
  overlay(sbHTML() + `<div class="bigtxt" style="font-size:34px;top:30%">${res === 'win' ? 'ניצחון! 🎉' : res === 'loss' ? 'הפסד 😞' : 'תיקו 🤝'}</div><div class="card" style="text-align:center"><div class="t">${rating ? 'הציון שלך: ' + rating + (mom ? ' · 🏅 שחקן המשחק!' : '') : 'לא שיחקת היום'}</div><p>${M.g ? '⚽ ' + M.g + ' שערים · ' : ''}${M.a ? '🅰️ ' + M.a + ' בישולים · ' : ''}${M.def ? '🛡️ ' + M.def + ' חטיפות' : ''}</p></div>`);
  if (mom) fx({ fans: 6, coach: 3 });
  if (S.susp > 0 && !M.red) S.susp--; if (S.injury > 0 && M.st === 'inj') S.injury--;
  delete S.flags.provoked; delete S.flags.captain; delete S.flags.redCard_; M.redCard = M.red;
  btns([{ t: '🎤 למסיבת העיתונאים', c: 'go', f: pressConf }]);
}

/* ================= press + fans ================= */
function pressConf() { setMood('tense');
  WD.wPress(lk()); const M = S.match; overlay('<div class="cap">🎤 מסיבת עיתונאים</div>');
  const qs = [rnd(PRESS[M.res])]; const sp = PRESS.special.filter(q => q.cond(S)); if (sp.length) qs.push(rnd(sp)); else if (M.red) qs.push(PRESS.special[2]);
  let i = 0;
  const ask = () => {
    if (i >= qs.length) { S.flags.redCard = 0; return cont('לצאת לאוהדים ✍️', () => fansScene()) }
    const q = qs[i++]; const j = rnd(W.o.press); W.o.asker = j; talk(j, 3); shutter();
    overlay(`<div class="cap">🎤 שאלה ${i} מתוך ${qs.length}</div>` + talkHTML('🎙️', 'עיתונאי')); say(q.q);
    choice(q.a, '', a => { W.o.asker = null; talk(W.o.me, 2.5); fx(a.e); if (a.set) Object.assign(S.flags, a.set); [0, 200, 450].forEach(d => setTimeout(shutter, d)); W.o.flash.intensity = 4; cont('שאלה הבאה', ask) });
  };
  ask();
}
function fansScene() { setMood('home');
  WD.wFans(lk()); const o = W.o; let served = 0;
  const next = () => {
    if (o.cur >= o.fans.length) return done();
    const kid = o.cur === 3;
    overlay(`<div class="cap">✍️ אוהדים מחכים לך (${o.cur + 1}/${o.fans.length})</div>` + (kid ? talkHTML('🧒', 'ילד עם שלט') : ''));
    if (kid) say('״אתה הגיבור שלי!!״ – הילד מחזיק שלט שהכין בעצמו');
    btns([{ t: '✍️ חתימה', c: 'go', f: () => autograph(ok => { served++; fx({ fans: ok ? (kid ? 5 : 2) : 1, energy: -2 }); expr(o.fans[o.cur], 'happy'); o.cur++; next() }) }, { t: '📸 סלפי', c: 'go', f: () => selfie(ok => { served++; fx({ fans: ok ? (kid ? 5 : 2) : 1, energy: -2 }); o.cur++; next() }) }, { t: '👋 לסיים וללכת הביתה', c: 'bad', f: done }]);
  };
  const done = () => { if (served < 2) { fx({ fans: -4 }); pop('האוהדים מאוכזבים...', '#ff6b6b') } else if (served >= 5) fx({ morale: 4 }); matchEvening() };
  next();
}
function fanSigning(n, hubMode, done) {
  let k = 0; const step = () => { if (k >= n) return done(); overlay(`<div class="cap">✍️ אוהדים ליד הגדר (${k + 1}/${n})</div>`); btns([{ t: '✍️ לחתום', c: 'go', f: () => autograph(ok => { k++; fx({ fans: ok ? 2 : 1 }); step() }) }, { t: '📸 סלפי', c: 'go', f: () => selfie(ok => { k++; fx({ fans: ok ? 2 : 1 }); step() }) }]) }; step();
}
function autograph(done, forced) {
  const item = forced || rnd(['shirt', 'ball', 'poster']);
  if (W.o && W.o.setSign) W.o.setSign(true, item);
  ovAdd('<canvas id="sig"></canvas><div class="sigt">✍️ חתום כאן עם האצבע!</div>');
  const cv = $('#sig'); cv.width = cv.clientWidth * 2; cv.height = cv.clientHeight * 2; const g = cv.getContext('2d'); const Wc = cv.width, Hc = cv.height;
  // what the fan hands you: a shirt with your number, a ball, or a poster
  g.fillStyle = '#f5efe0'; g.fillRect(0, 0, Wc, Hc);
  if (item === 'shirt') { g.fillStyle = '#d62828'; g.beginPath(); const cx = Wc / 2, w0 = Wc * .34; g.moveTo(cx - w0 * .45, Hc * .14); g.lineTo(cx - w0, Hc * .26); g.lineTo(cx - w0 * .85, Hc * .44); g.lineTo(cx - w0 * .62, Hc * .4); g.lineTo(cx - w0 * .62, Hc * .92); g.lineTo(cx + w0 * .62, Hc * .92); g.lineTo(cx + w0 * .62, Hc * .4); g.lineTo(cx + w0 * .85, Hc * .44); g.lineTo(cx + w0, Hc * .26); g.lineTo(cx + w0 * .45, Hc * .14); g.quadraticCurveTo(cx, Hc * .24, cx - w0 * .45, Hc * .14); g.fill(); g.fillStyle = '#fff'; g.font = `900 ${Hc * .3 | 0}px Heebo,Arial`; g.textAlign = 'center'; g.fillText(S.look.num, cx, Hc * .76); g.font = `800 ${Hc * .06 | 0}px Heebo,Arial`; g.fillText(S.look.name, cx, Hc * .36) }
  else if (item === 'ball') { g.fillStyle = '#fff'; g.beginPath(); g.arc(Wc / 2, Hc / 2, Math.min(Wc, Hc) * .4, 0, 7); g.fill(); g.strokeStyle = '#999'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#222'; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, rr = i ? Math.min(Wc, Hc) * .26 : 0, x = Wc / 2 + Math.cos(a) * rr, y = Hc / 2 + Math.sin(a) * rr; g.beginPath(); for (let k = 0; k < 5; k++) { const b2 = k / 5 * 6.28 - 1.57; g.lineTo(x + Math.cos(b2) * Hc * .06, y + Math.sin(b2) * Hc * .06) } g.fill() } }
  else if (item === 'contract' || item === 'napkin') { g.fillStyle = '#fff'; g.fillRect(Wc * .08, Hc * .05, Wc * .84, Hc * .9); g.fillStyle = '#333'; g.textAlign = 'center'; g.direction = 'rtl'; g.font = `800 ${Hc * .06 | 0}px Heebo,Arial`; g.fillText(item === 'napkin' ? 'הסכם מקדים 🤫' : 'הסכם חסות – ספורט פלוס', Wc / 2, Hc * .16); g.fillStyle = '#bbb'; for (let i = 0; i < 6; i++) g.fillRect(Wc * .16, Hc * (.26 + i * .07), Wc * (.68 - (i % 3) * .08), Hc * .018); g.fillStyle = '#1a237e'; g.font = `700 ${Hc * .045 | 0}px Heebo,Arial`; g.fillText('חתימת השחקן: ______________', Wc / 2, Hc * .86) }
  else { const gr = g.createLinearGradient(0, 0, 0, Hc); gr.addColorStop(0, '#1d3557'); gr.addColorStop(1, '#d62828'); g.fillStyle = gr; g.fillRect(Wc * .1, Hc * .06, Wc * .8, Hc * .88); g.fillStyle = '#ffd400'; g.font = `900 ${Hc * .09 | 0}px Heebo,Arial`; g.textAlign = 'center'; g.direction = 'rtl'; g.fillText(TEAMS[0].n, Wc / 2, Hc * .2); g.font = `900 ${Hc * .34 | 0}px Heebo,Arial`; g.fillStyle = '#fff'; g.fillText(S.look.num, Wc / 2, Hc * .62); g.font = `800 ${Hc * .07 | 0}px Heebo,Arial`; g.fillText(S.look.name, Wc / 2, Hc * .78) }
  // smooth marker ink: curves through midpoints, slightly thicker when slow
  g.lineCap = g.lineJoin = 'round'; g.strokeStyle = item === 'ball' ? '#1a237e' : '#111';
  let len = 0, down = false, pts = [], lw = 9;
  const P = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * cv.width / b.width, (e.clientY - b.top) * cv.height / b.height] };
  cv.onpointerdown = e => { e.preventDefault(); down = true; cv.setPointerCapture(e.pointerId); pts = [P(e)]; const [x, y] = pts[0]; g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x, y, lw / 2, 0, 7); g.fill() };
  cv.onpointermove = e => { if (!down) return; const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : [e]; for (const q of (ev.length ? ev : [e])) { const p = P(q), l = pts[pts.length - 1]; const d = Math.hypot(p[0] - l[0], p[1] - l[1]); if (d < 1.5) continue; len += d; lw += ((d > 18 ? 6 : 10) - lw) * .25; pts.push(p);
      if (pts.length >= 3) { const [a, b2, c] = pts.slice(-3); g.lineWidth = lw; g.beginPath(); g.moveTo((a[0] + b2[0]) / 2, (a[1] + b2[1]) / 2); g.quadraticCurveTo(b2[0], b2[1], (b2[0] + c[0]) / 2, (b2[1] + c[1]) / 2); g.stroke() } }
    if (len > 30 && Math.random() < .08) tone(1200 + Math.random() * 400, .02, 'sine', .02) };
  cv.onpointerup = cv.onpointercancel = () => { down = false; pts = [] };
  btns([{ t: 'סיימתי ✔', c: 'go', f: () => { const ok = len > 450; const s0 = $('#sig'), s1 = document.querySelector('.sigt'); s0 && s0.remove(); s1 && s1.remove(); if (W.o && W.o.setSign) W.o.setSign(false, item, ok); pop(ok ? 'חתימה יפה! ✨' : 'חתימה קצת עלובה 😅', ok ? '#7f7' : '#ffcc33'); setTimeout(() => done(ok), ok ? 900 : 300) } }]);
}
function selfie(done) {
  ovAdd('<div class="phone"><div class="ringc" id="rc"></div></div>'); let t0 = performance.now(), ok = false, over = false;
  const loop = () => { if (over) return; const ph = ((performance.now() - t0) / 900) % 1; const g = ph > .62 && ph < .8; const rc = $('#rc'); if (rc) rc.style.borderColor = g ? '#2fc56e' : '#ff4d4d'; ok = g; requestAnimationFrame(loop) }; loop();
  btns([{ t: '📸 צלם כשהעיגול ירוק!', c: 'gold big', f: () => { over = true; shutter(); ovAdd('<div class="flash"></div>'); setTimeout(() => { document.querySelectorAll('.phone,.flash').forEach(e => e.remove()); pop(ok ? 'תמונה מושלמת! 🤳' : 'יצא מטושטש 😅', ok ? '#7f7' : '#ffcc33'); done(ok) }, 450) } }]);
}
function matchEvening() {
  const M = S.match; WD.wHome(lk(), true, S.own); S.time = 21 * 60; hud();
  const txt = { win: 'הטלפון לא מפסיק לצלצל מהודעות מזל טוב 🎉', loss: 'ערב שקט. קשה לישון אחרי הפסד...', draw: 'נקודה אחת. אפשר יותר.' }[M.res];
  overlay(`<div class="cap">🌙 ${txt}</div>`);
  const ev = Math.random() < .5 ? pickEvent('evening') : null;
  const pay = () => { const sal = S.salary || 8000, bon = (M.res === 'win' ? 3000 : M.res === 'draw' ? 1000 : 0) + M.g * 1500 + M.a * 800 + (M.rating >= 8.3 ? 2000 : 0); card('💰', 'תלוש שכר שבועי', `₪${(sal + bon).toLocaleString()}`, `משכורת ₪${sal.toLocaleString()} + בונוסים ₪${bon.toLocaleString()}${M.g ? ' (שערים)' : ''}${M.res === 'win' ? ' (ניצחון)' : ''}`); mod('money', sal + bon); cont('יפה! 💸', fin0) };
  const fin0 = () => {
    openModal(`<h3 style="margin:4px 0">סוף שבוע ${S.week} – ${TEAMS[0].n} ${M.us}:${M.them} ${TEAMS[M.opp].n}</h3>${tableHTML()}${statsHTML()}`);
    btns([{ t: S.week >= WEEKS ? '🏆 לסיום העונה' : `▶ לשבוע ${S.week + 1}`, c: 'go big', f: () => { $('#modal').style.display = 'none'; S.week++; S.day = 0; S.absDay++; S.energy = clamp(S.energy + 30); delete S.match; if (S.week > WEEKS) return seasonEnd(); saveG(); startDay() } }]);
  };
  const fin = pay;
  if (ev) runEvent(ev, fin); else fin();
}
function seasonEnd() { setMood('match');
  const st = standings(), pos = st.findIndex(r => r.i === 0) + 1; const avg = S.ratings.length ? S.ratings.reduce((a, b) => a + b, 0) / S.ratings.length : 0;
  WD.wTitle(lk()); try { localStorage.removeItem('fbday-career') } catch (e) { }
  const aw = []; if (pos === 1) aw.push('🏆 אלופי הליגה!'); if (avg >= 7.3) aw.push('⭐ שחקן העונה'); if (S.goals >= 6) aw.push('👟 מלך השערים'); if (S.fans >= 85) aw.push('📣 אהוב הקהל');
  const head = pos === 1 ? 'אלופים!!! 🏆' : pos <= 3 ? `מקום ${pos} – עונה מצוינת!` : pos <= 5 ? `מקום ${pos} – עונה סבירה` : `מקום ${pos} – עונה קשה`;
  if (pos === 1) { roar(3, .35); win() }
  overlay(`<div class="tcard"><h1>${head}</h1><p>${aw.join(' · ') || 'בלי פרסים השנה – בעונה הבאה!'}</p><p class="small">⚽ ${S.goals} שערים · 🅰️ ${S.assists} בישולים · ⭐ ציון ממוצע ${avg ? avg.toFixed(1) : '-'}</p></div>`);
  const good = pos <= 3 || avg >= 7.2 || S.goals >= 7 || ((S.flags.transfer || S.flags.transferLater) && avg >= 6.8), bad = !good && pos >= 6;
  const again = (msg) => btns([{ t: '🔄 עונה נוספת עם אותו שחקן', c: 'go', f: () => { newCareer(S.look, true); hud(); startDay() } }, { t: '⭐ קריירה חדשה', f: creator }], msg || '');
  if (bad) { setTimeout(() => { card('📉', 'סוף עונה', 'עונה קשה... מתחילים מחדש', `מקום ${pos}. אף קבוצה לא דפקה בדלת הפעם. המאמן: ״מתחילים עונה חדשה מאפס – הפעם עם הרבה יותר עבודה.״`); btns([{ t: '💪 עונה חדשה – הפעם זה יהיה אחרת', c: 'go big', f: () => { newCareer(S.look, true); hud(); startDay() } }, { t: '⭐ קריירה חדשה', f: creator }], '') }, 2200); return }
  if (!good) return again('עונה סבירה. ממשיכים לעבוד 💪');
  setTimeout(() => transferTalk(pos, avg, again), 2200);
}
/* ---------- good season: a bigger club wants you – negotiate the contract ---------- */
function transferTalk(pos, avg, again) { setMood('tense');
  const k = TEAMS.map((t, i) => ({ t, i })).filter(x => x.i).sort((a, b) => b.t.str - a.t.str)[0].i, club = TEAMS[k];
  const base = Math.round((S.salary || 8000) * (1.6 + (avg - 6.8) * .4) / 500) * 500; let offer = base, bonus = 20000, round = 0, mood = 1;
  const greed = Math.max(.15, .55 - (avg - 7) * .25 - (pos === 1 ? .15 : 0)); // chance they lose patience per push
  WD.wSet('cafe', lk(), { who: 'agent' }); const o = W.o;
  const show = (line) => { overlay(`<div class="cap">🤝 משא ומתן – ${club.n}</div>` + talkHTML('🕴️', 'המנהל המקצועי של ' + club.n) + `<div class="offer"><b>${club.n}</b><span>משכורת שבועית: <b>₪${offer.toLocaleString()}</b></span><span>מענק חתימה: <b>₪${bonus.toLocaleString()}</b></span><span>${'🙂'.repeat(Math.max(1, Math.round(mood * 3)))} סבלנות</span></div>`); say(line, o.ppl.other) };
  show(`״עונה מדהימה. אנחנו רוצים אותך ב${club.n}. ₪${offer.toLocaleString()} לשבוע + ₪${bonus.toLocaleString()} מענק חתימה.״`);
  const ask = () => btns([
    { t: '💰 לבקש משכורת גבוהה יותר', f: () => push('sal') },
    { t: '🎁 לבקש מענק חתימה גדול יותר', f: () => push('bonus') },
    { t: '✍️ לקבל ולחתום', c: 'go', f: sign },
    { t: `❤️ להישאר ב${TEAMS[0].n}`, f: stay }], round ? `סיבוב ${round}/3` : 'מה עונים?');
  function push(what) {
    round++; talk(o.me, 2);
    if (Math.random() < greed * (round / 2)) { mood = 0; show('״אנחנו לא נמשיך ככה. ההצעה יורדת מהשולחן.״'); talk(o.ppl.other, 2); fail(); return btns([{ t: '😬 טוב... נשאר בבית', c: 'go', f: stay }], 'הם קמו מהשולחן') }
    if (what === 'sal') offer = Math.round(offer * (1.1 + Math.random() * .1) / 500) * 500; else bonus += 10000 + Math.round(Math.random() * 3) * 5000;
    mood = Math.max(.2, mood - .3); talk(o.ppl.other, 2); win();
    show(what === 'sal' ? `״בסדר... ₪${offer.toLocaleString()} לשבוע. זה כבר הרבה.״` : `״נעלה את המענק ל-₪${bonus.toLocaleString()}. סופי?״`);
    if (round >= 3) return btns([{ t: '✍️ לחתום', c: 'go', f: sign }, { t: `❤️ להישאר ב${TEAMS[0].n}`, f: stay }], 'זו ההצעה האחרונה שלהם'); ask();
  }
  function sign() {
    say('״חתום כאן – וברוך הבא!״', o.ppl.other);
    autograph(() => {
      talk(o.ppl.other, 2); talk(o.me, 2); roar(1.5, .2);
      const old = TEAMS[0].n, nn = club.n; TEAMS[k].n = old; TEAMS[0].str = Math.max(TEAMS[0].str, club.str) + 2;
      S.teamName = nn; setTeam(nn); S.salary = offer; S.money += bonus; hud();
      card('✈️', 'העברה רשמית!', `${S.look.name} עובר ל${nn}`, `משכורת ₪${offer.toLocaleString()} לשבוע · מענק חתימה ₪${bonus.toLocaleString()} נכנס לחשבון. ${old} מאחלת לך בהצלחה.`);
      S.leagueNames = TEAMS.map(t => t.n);
      btns([{ t: `⚽ עונה חדשה ב${nn}`, c: 'go big', f: () => { newCareer(S.look, true); hud(); startDay() } }], '');
    }, 'contract');
  }
  function stay() { S.fans = clamp(S.fans + 15); S.salary = Math.round((S.salary || 8000) * 1.25 / 500) * 500; overlay(`<div class="tcard"><h1>אגדה של ${TEAMS[0].n} ❤️</h1><p>האוהדים שרים את השם שלך. המועדון העלה לך את המשכורת ל-₪${S.salary.toLocaleString()} לשבוע.</p></div>`); again() }
  const A2 = (p, c) => onceAt(p, c, 0, 'idle');
  setTimeout(ask, 400);
}

/* ================= boot ================= */
(async () => {
  const LD = $('#load');
  try {
    const files = [['ch38', 'models/ch38.json', 1431726], ['ch28', 'models/ch28.json', 1454359], ['ch26', 'models/ch26.json', 1649756], ['anims', 'models/anims.json', 3176120]];
    const TOT = files.reduce((a, f) => a + f[2], 0), got = {};
    const STEPS = ['טוען את השחקנים…', 'מכין את המגרש…', 'מדליק את הזרקורים…', 'מחמם את השרירים…', 'בונה את פריז…'];
    const TIPS = ['💡 טיפ: אימון טוב באמצע השבוע = משחק טוב בסופ״ש', '🗼 אחרי האימון אפשר לטייל בפריז – 26 אטרקציות מחכות', '🛵 בפריז אפשר לשכור קטנוע או רכב ולנסוע בעיר', '🪩 מסיבה במועדון כיפית – אבל למחרת קמים עייפים', '💐 פרחים לפני דייט עושים את כל ההבדל', '📣 האוהדים אוהבים סלפי – אבל המאמן אוהב אימונים', '🥗 תזונה טובה = יותר אנרגיה במגרש'];
    let ti = 0; const tipT = setInterval(() => { const e = $('#ltip'); if (!e) return clearInterval(tipT); e.classList.add('hide'); setTimeout(() => { ti = (ti + 1) % TIPS.length; e.textContent = TIPS[ti]; e.classList.remove('hide') }, 400) }, 3200);
    const show = () => { const n = Object.values(got).reduce((a, b) => a + b, 0), pc = Math.min(100, n / TOT * 100); const e = $('#lbi'), b = $('#lbb'), t = $('#lpc'); if (e) e.style.width = pc + '%'; if (b) b.style.left = pc + '%'; if (t) t.textContent = `${STEPS[Math.min(STEPS.length - 1, pc / 20 | 0)]} ${pc | 0}%` };
    const fetchText = async (k, u) => { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + u); const rd = r.body.getReader(), parts = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; got[k] = n; show() } return new TextDecoder().decode(await new Blob(parts).arrayBuffer()) };
    const toGLB = async txt => {
      const j = JSON.parse(txt); const uri = j.buffers[0].uri; delete j.buffers[0].uri;
      const s = atob(uri.slice(uri.indexOf(',') + 1)), bin = new Uint8Array(s.length); for (let i = 0; i < s.length; i++)bin[i] = s.charCodeAt(i);
      j.buffers[0].byteLength = bin.length;
      const js = new TextEncoder().encode(JSON.stringify(j)); const jl = (js.length + 3) & ~3, bl = (bin.length + 3) & ~3;
      const glb = new Uint8Array(20 + jl + 8 + bl), dv = new DataView(glb.buffer);
      dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, glb.length, true); dv.setUint32(12, jl, true); dv.setUint32(16, 0x4E4F534A, true); glb.fill(32, 20, 20 + jl); glb.set(js, 20);
      const o2 = 20 + jl; dv.setUint32(o2, bl, true); dv.setUint32(o2 + 4, 0x004E4942, true); glb.set(bin, o2 + 8);
      return new Promise((res, rej) => new GLTFLoader().parse(glb.buffer, '', res, rej));
    };
    const txts = await Promise.all(files.map(f => fetchText(f[0], f[1])));
    const models = {}; for (let i = 0; i < 3; i++) models[files[i][0]] = await toGLB(txts[i]);
    const gltf = null; setModels(models, JSON.parse(txts[3]));
    hud();
    window.__G = { attraction, dismount, startDog, startFanChase, dare, parisClub, vehicleMenu, taxi, setGfx, DBG, talkGuy, bend, idle, talkGirl, dateDinner, atMine, atHers, hub, mall, mallSpot, mallFans, gamesShop, clothesShop, sushiBar, concert, bakery, bakerySpot, paris, parisStation, callFriend, streetFan, buy, night, hubPop, scrollPhone, eatScene, transferTalk, playScene, adShoot, sprintRace, input, S, contract, gymSession, runToTraining, subScene, shop, phoneEvent, skipToMatch, nextSeg, creator, titleScreen, startDay, bedroom, kitchen, commute, hub, locker, kickoff, pressConf, fansScene, evening, matchMorning, seasonEnd, newCareer, attackMoment, defendMoment, matchWorld, runDrill, W, coachOffice };
    clearInterval(tipT); { const t = $('#lpc'); if (t) t.textContent = 'מוכן! ⚽ 100%' } const e2 = $('#lbi'); if (e2) e2.style.width = '100%';
    const fade = () => setTimeout(() => { LD.classList.add('out'); setTimeout(() => LD.remove(), 800) }, 350);
    if (location.hash.startsWith('#t-')) { LD.remove(); return } titleScreen(); fade();
  } catch (e) { console.error(e); const t = $('#lpc'); if (t) { t.className = 'lpc err'; t.textContent = 'שגיאה בטעינה – רענן את הדף (' + (e && e.message || e) + ')' } }
})();
