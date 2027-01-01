/* Opslag en rekenwerk, los van het scherm */
const KEY = "stack-v1";
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));
const fresh = () => ({ v: 2, program: [], custom: [], history: [], active: null, notes: {}, steps: {}, goals: {}, meas: {}, mgoals: {}, backup: 0,
  theme: "auto", sound: true, autoRest: true, awake: true, tips: true, bar: 20, weekGoal: 3, def: { sets: 3, lo: 8, hi: 12, rest: 90 } });
/* Gegevens uit de eerste versie omzetten */
function upgrade(d) {
  const s = { ...fresh(), ...d }; s.def = { ...fresh().def, ...s.def };
  if (Array.isArray(s.body)) { if (s.body.length) s.meas.weight = s.body.map(b => ({ d: b.d, v: b.kg })); if (s.bodyGoal) s.mgoals.weight = s.bodyGoal; }
  /* Spiergroepen uit de Nederlandse versie */
  const nl = { Borst: "Chest", Rug: "Back", Schouders: "Shoulders", "Achterkant schouder": "Rear delts", Billen: "Glutes", Kuiten: "Calves", Buik: "Abs" };
  s.custom.forEach(e => e.m = nl[e.m] || e.m);
  [...s.history, s.active].forEach(h => { if (h && h.name === "Losse training") h.name = "Quick workout"; });
  delete s.body; delete s.bodyGoal; s.v = 2; return s;
}

let S;
function load() {
  try { const raw = localStorage.getItem(KEY); S = raw ? upgrade(JSON.parse(raw)) : fresh(); }
  catch (e) { S = fresh(); }
}
let saveFailed = false;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; }
  catch (e) { if (!saveFailed) { saveFailed = true; if (window.toast) toast("Couldn’t save. Export a backup in Settings."); } }
}

const exOf = id => LIB.find(e => e.id === id) || S.custom.find(e => e.id === id) || { id, name: "Deleted exercise", m: "Back", sec: [], kind: "stapel", step: 5 };
const stepOf = id => S.steps[id] || exOf(id).step;
const allEx = () => [...LIB, ...S.custom.filter(e => !e.gone)];

const round = n => Math.round(n * 100) / 100;
const num = n => round(n).toLocaleString("en-GB", { maximumFractionDigits: 2 });
const parseNum = s => { const n = parseFloat(String(s).replace(",", ".")); return isFinite(n) ? n : null; };
const dayKey = t => { const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
const fromKey = k => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d, 12); };
function weekStart(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d; }
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const clock = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

/* Geschatte 1RM volgens Epley; boven 15 reps wordt de schatting te onbetrouwbaar */
const e1rm = s => s.w > 0 ? s.w * (1 + Math.min(s.r, 15) / 30) * (s.r === 1 ? 30 / 31 : 1) : 0;
const work = sets => sets.filter(s => !s.warm);

/* Alle keren dat een oefening gedaan is, nieuwste eerst */
function sessions(ex) {
  const out = [];
  for (const h of S.history) for (const it of h.items) if (it.ex === ex && work(it.sets).length) out.push({ start: h.start, dayId: h.dayId, sets: work(it.sets) });
  return out.sort((a, b) => b.start - a.start);
}
function lastTime(ex, dayId) { const s = sessions(ex); return s.find(x => x.dayId === dayId) || s[0] || null; }

function records(ex, sess) {
  let w = null, e = null, r = null;
  for (const s of (sess || sessions(ex))) for (const x of s.sets) {
    const v = { ...x, start: s.start };
    if (!w || x.w > w.w || (x.w === w.w && x.r > w.r)) w = v;
    if (!e || e1rm(x) > e1rm(e)) e = v;
    if (!r || x.r > r.r) r = v;
  }
  return { w, e, r };
}

/* Dubbele progressie: eerst meer reps, bovenaan de reeks pas meer gewicht */
function plan(item, dayId) {
  const ex = exOf(item.ex), step = stepOf(item.ex), last = lastTime(item.ex, dayId), body = ex.kind === "lichaam";
  const mk = f => Array.from({ length: item.sets }, (_, i) => ({ ...f(i), done: false, warm: false }));
  if (!last) {
    return { kind: "new", text: `First time. Find a weight you can lift for ${item.lo} to ${item.hi} reps.`, sets: mk(() => ({ w: KINDS[ex.kind].first, r: item.lo })) };
  }
  const L = last.sets, at = i => L[Math.min(i, L.length - 1)], top = Math.max(...L.map(s => s.w));
  if (!S.tips) return { kind: "same", last, text: "", sets: mk(i => ({ w: at(i).w, r: at(i).r })) };
  if (L.length >= item.sets && L.every(s => s.r >= item.hi)) {
    if (body && top === 0) return { kind: "up", last, text: `You hit ${item.hi} reps in every set. Add one rep today.`, sets: mk(i => ({ w: 0, r: at(i).r + 1 })) };
    return { kind: "up", last, text: `You hit ${item.hi} reps in every set. Add ${num(step)} kg today.`, sets: mk(() => ({ w: round(top + step), r: item.lo })) };
  }
  if (L.every(s => s.r < item.lo) && top - step > 0) {
    return { kind: "down", last, text: `You stayed under ${item.lo} reps last time. Drop ${num(step)} kg.`, sets: mk(() => ({ w: round(top - step), r: item.lo })) };
  }
  return { kind: "same", last, text: `Add a rep. Once every set hits ${item.hi}, the weight goes up.`, sets: mk(i => ({ w: at(i).w, r: Math.min(item.hi, at(i).r + 1) })) };
}

function startWorkout(day) {
  S.active = { id: uid(), dayId: day.id, name: day.name, start: Date.now(), cur: 0, rest: null,
    items: day.items.map(it => { const p = plan(it, day.id); return { ...it, hint: p.text, sets: p.sets }; }) };
  save();
}

/* Is deze set een record ten opzichte van alles hiervoor, ook eerder in deze training? */
function isRecord(ex, set) {
  if (set.warm) return false;
  const old = sessions(ex); if (!old.length) return false;
  const now = { start: Date.now(), sets: S.active ? S.active.items.filter(i => i.ex === ex).flatMap(i => i.sets.filter(s => s.done && s !== set && !s.warm)) : [] };
  const b = records(ex, [...old, now]);
  return set.w > 0 ? e1rm(set) > e1rm(b.e) + 0.01 || set.w > b.w.w : b.w.w === 0 && set.r > b.r.r;
}

const volume = h => h.items.reduce((a, it) => a + work(it.sets).reduce((b, s) => b + s.w * s.r, 0), 0);
const setCount = h => h.items.reduce((a, it) => a + work(it.sets).length, 0);

function finishWorkout() {
  const a = S.active;
  const h = { id: a.id, dayId: a.dayId, name: a.name, start: a.start, end: Date.now(),
    items: a.items.map(it => ({ ex: it.ex, sets: it.sets.filter(s => s.done).map(s => ({ w: s.w, r: s.r, ...(s.warm && { warm: true }), ...(s.pr && { pr: true }) })) })).filter(it => it.sets.length) };
  S.active = null;
  if (h.items.length) S.history.push(h);
  save();
  return h.items.length ? h : null;
}

/* Sets per spiergroep; een hulpspier telt voor een halve set */
function muscleSets(from, to) {
  const m = Object.fromEntries(MUSCLES.map(x => [x, 0]));
  for (const h of S.history) if (h.start >= from && h.start < to) for (const it of h.items) {
    const e = exOf(it.ex), n = work(it.sets).length;
    m[e.m] += n; e.sec.forEach(x => m[x] += n / 2);
  }
  return m;
}

/* Schijven per kant op een stang */
function plates(w) {
  let side = (w - S.bar) / 2; if (side < 0) return null;
  const out = []; for (const p of [25, 20, 15, 10, 5, 2.5, 1.25]) while (side >= p - 1e-6) { out.push(p); side -= p; }
  return { out, rest: round(side) };
}

function validBackup(d) { return d && d.app === "stack" && d.data && Array.isArray(d.data.history) && Array.isArray(d.data.program); }

/* ---------- Metingen ---------- */
const measList = id => S.meas[id] || [];
const measLast = id => measList(id).at(-1) || null;
function setMeas(id, d, v) { S.meas[id] = measList(id).filter(x => x.d !== d).concat({ d, v }).sort((a, b) => a.d < b.d ? -1 : 1); }
function addTemplate(i) {
  const taken = new Set(S.program.map(d => d.day));
  for (const [name, day, items] of TEMPLATES[i].days) S.program.push({ id: "d" + uid(), name, day: taken.has(day) ? null : day, items: items.map(([ex, sets, lo, hi, rest]) => ({ ex, sets, lo, hi, rest })) });
  save();
}

/* ---------- Foto’s: op het toestel zelf, in IndexedDB ---------- */
let PH = [], dbp = null;
const db = () => dbp ||= new Promise((ok, no) => { const q = indexedDB.open("stack-fotos", 1); q.onupgradeneeded = () => { q.result.createObjectStore("meta", { keyPath: "id" }); q.result.createObjectStore("data"); }; q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
async function tx(mode, f) { const d = await db(); return new Promise((ok, no) => { const t = d.transaction(["meta", "data"], mode), q = f(t.objectStore("meta"), t.objectStore("data")); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); }); }
const sortPh = () => PH.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : 0);
async function loadPhotos() { PH = await tx("readonly", m => m.getAll()) || []; sortPh(); }
async function putPhoto(meta, buf) { await tx("readwrite", (m, d) => { m.put(meta); if (buf) d.put(buf, meta.id); }); PH = PH.filter(p => p.id !== meta.id).concat(meta); sortPh(); }
async function dropPhoto(id) { await tx("readwrite", (m, d) => { m.delete(id); d.delete(id); }); PH = PH.filter(p => p.id !== id); }
const photoBuf = id => tx("readonly", (m, d) => d.get(id));

/* Opnamedatum uit de foto zelf, als die erin staat */
function exifDate(buf) {
  try {
    const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return null;
    for (let o = 2; o < v.byteLength - 12;) {
      const mark = v.getUint16(o), len = v.getUint16(o + 2);
      if (mark === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) {
        const b = o + 10, le = v.getUint16(b) === 0x4949, u2 = p => v.getUint16(p, le), u4 = p => v.getUint32(p, le);
        const find = (ifd, tag) => { for (let i = 0, n = u2(ifd); i < n; i++) { const e = ifd + 2 + i * 12; if (u2(e) === tag) return e; } return 0; };
        const sub = find(b + u4(b + 4), 0x8769), e = sub && find(b + u4(sub + 8), 0x9003); if (!e) return null;
        let s = ""; for (let i = 0; i < 10; i++) s += String.fromCharCode(v.getUint8(b + u4(e + 8) + i));
        return /^\d{4}:\d\d:\d\d$/.test(s) && s > "1990" ? s.replace(/:/g, "-") : null;
      }
      if ((mark & 0xFF00) !== 0xFF00) return null; o += 2 + len;
    }
  } catch (e) {} return null;
}
