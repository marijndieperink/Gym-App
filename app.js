const $ = (q, r = document) => r.querySelector(q);
const $$ = (q, r = document) => [...r.querySelectorAll(q)];
const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const date = (t, o) => new Date(t).toLocaleDateString("en-GB", o || { weekday: "short", day: "numeric", month: "short" });
const svg = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const I = {
  train: svg('<path d="M5 5h14M5 9.5h14M5 14h9M5 18.5h14"/><path d="M17 14h5"/>'),
  log: svg('<path d="M6 3h12v18H6zM9.5 8h5M9.5 12h5M9.5 16h3"/>'),
  prog: svg('<path d="M4 18l5-6 4 3 7-9M15 6h5v5"/>'),
  ex: svg('<path d="M3 12h18M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5"/>'),
  left: svg('<path d="M15 5l-7 7 7 7"/>'),
  right: svg('<path d="M9 5l7 7-7 7"/>'),
  set: svg('<path d="M4 6h10M4 12h16M4 18h7"/><circle cx="17.5" cy="6" r="2"/><circle cx="14.5" cy="18" r="2"/>'),
  more: svg('<circle cx="5" cy="12" r=".8"/><circle cx="12" cy="12" r=".8"/><circle cx="19" cy="12" r=".8"/>'),
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  down: svg('<path d="M5 9l7 7 7-7"/>'),
  up: svg('<path d="M5 15l7-7 7 7"/>')
};
let tab = "train", sel = 0;
const act = {};

/* ---------- Basis ---------- */
function render() {
  $("#tabs").innerHTML = [["train", "Workout"], ["ex", "Exercises"], ["log", "Log"], ["prog", "Progress"], ["set", "Settings"]]
    .map(([k, n]) => `<button data-a="tab:${k}"${tab === k ? ' aria-current="page"' : ""}>${I[k]}${n}</button>`).join("");
  $("#app").innerHTML = { train: vTrain, ex: vEx, log: vLog, prog: vProg, set: vSet }[tab]();
  wireCharts($("#app"));
}
act.tab = k => { tab = k; render(); scrollTo(0, 0); };

document.addEventListener("click", e => {
  if (e.target === $("#sheet")) return closeSheet();
  const b = e.target.closest("[data-a]"); if (!b) return;
  const [f, ...a] = b.dataset.a.split(":"); act[f](...a, b);
});
document.addEventListener("input", e => { const f = e.target.dataset.i; if (f) { const [n, ...a] = f.split(":"); act[n](e.target.value, ...a, e.target); } });

let sheetDone = null;
function sheet(title, body, onclose) {
  const d = $("#sheet"); sheetDone = onclose || null;
  d.innerHTML = `<div class="sh"><h2>${esc(title)}</h2><button class="ic" data-a="close" aria-label="Close">${I.x}</button></div><div class="sb">${body}</div>`;
  if (!d.open) d.showModal(); d.scrollTop = 0; wireCharts(d);
}
function closeSheet() { $("#sheet").close(); }
$("#sheet").addEventListener("close", () => { const f = sheetDone; sheetDone = null; if (f) f(); });
act.close = closeSheet;

let toastT;
function toast(text, undo, pr) {
  const t = $("#toast"); clearTimeout(toastT);
  t.className = pr ? "pr" : ""; t.innerHTML = `<span>${esc(text)}</span>${undo ? "<button>Undo</button>" : ""}`;
  /* In een open paneel moet de melding mee in de bovenste laag */
  ($("#sheet").open ? $("#sheet") : document.body).append(t); t.hidden = false;
  if (undo) $("button", t).onclick = () => { t.hidden = true; undo(); };
  toastT = setTimeout(() => { t.hidden = true; document.body.append(t); }, undo ? 6000 : 3000);
}
$("#sheet").addEventListener("close", () => document.body.append($("#toast")));

/* ---------- Training (start) ---------- */
const doneOn = d => S.history.filter(h => dayKey(h.start) === dayKey(d));
const est = d => Math.max(5, Math.round(d.items.reduce((a, i) => a + i.sets * (i.rest + 45), 0) / 300) * 5);
const byDay = l => [...l].sort((a, b) => (a.day === null ? 9 : (a.day + 6) % 7) - (b.day === null ? 9 : (b.day + 6) % 7));
const cap = s => s[0].toUpperCase() + s.slice(1);
const cnt = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function weekStrip() {
  const w0 = weekStart(Date.now()), t = dayKey(Date.now());
  return `<div class="week">${[0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = addDays(w0, i), h = doneOn(d), p = S.program.find(x => x.day === d.getDay()), nm = (h[0] || p || { name: "" }).name;
    return `<div class="${h.length ? "done" : p ? "plan" : ""}${dayKey(d) === t ? " now" : ""}"><i aria-label="${esc(nm || "rest")}${h.length ? ", done" : ""}">${esc(nm.slice(0, 5).trim())}</i>${DAYS[d.getDay()].slice(0, 3)}</div>`;
  }).join("")}</div>`;
}
const planRows = d => `<div class="list">${d.items.map(it => { const p = plan(it, d.id), s = p.sets[0];
  return `<button class="row" data-a="ex:${it.ex}"><div class="g">${esc(exOf(it.ex).name)}<span>${cnt(it.sets, "set", "sets")} of ${it.lo} to ${it.hi}</span></div><div class="n">${p.kind === "up" ? '<i class="up" role="img" aria-label="heavier than last time"></i>' : ""}${p.kind === "new" ? "" : s.w ? num(s.w) + " kg" : s.r + " reps"}</div></button>`; }).join("")}</div>`;
const dayRow = (d, f) => `<button class="row" data-a="${f}:${d.id}"><div class="g">${esc(d.name)}<span>${d.day === null ? "" : DAYS[d.day] + ", "}${cnt(d.items.length, "exercise", "exercises")}${d.items.length ? `, ${est(d)} min` : ""}</span></div><i class="chev"></i></button>`;

function vTrain() {
  const a = S.active, done = doneOn(Date.now()), wk = S.history.filter(h => h.start >= +weekStart(Date.now())).length;
  const today = !a && !done.length && S.program.find(x => x.day === new Date().getDay() && x.items.length);
  const rest = byDay(S.program).filter(d => d !== today), loose = main => `<button class="btn${main ? " main" : ""}" data-a="startfree">Start quick workout</button>`;
  let h = `<div class="head"><div><h1>Workout</h1><p class="soft">${cap(date(Date.now(), { weekday: "long", day: "numeric", month: "long" }))}</p></div><div class="wk"><b>${wk}/${S.weekGoal}</b><span>this week</span></div></div>${weekStrip()}`;
  if (a) { const n = a.items.reduce((x, i) => x + i.sets.filter(s => s.done).length, 0), m = a.items.reduce((x, i) => x + i.sets.length, 0);
    return h + `<div class="list pad"><strong>${esc(a.name)} in progress</strong><p class="soft">${n} of ${m} sets done</p></div><div class="btns"><button class="btn main" data-a="resume">Keep going</button></div>`; }
  if (!S.program.length) return h + `${done.length ? `<h2>Done today</h2><div class="list">${done.map(hRow).join("")}</div>` : ""}<div class="btns">${loose(true)}</div><p class="soft small" style="margin:10px 4px 0">Start empty and pick exercises as you go.</p>
    <h2>Prefer a fixed plan?</h2><div class="list"><button class="row" data-a="newday"><div class="g">Create your own workout<span>Choose exercises, sets, reps and a day</span></div><i class="chev"></i></button><button class="row" data-a="templates"><div class="g">Start from a sample plan<span>You can change everything afterwards</span></div><i class="chev"></i></button></div>`;
  if (today) h += `<h2>Today: ${esc(today.name)}</h2>${planRows(today)}<div class="btns"><button class="btn main" data-a="start:${today.id}">Start ${esc(today.name)}</button>${loose()}</div>`;
  else h += `${done.length ? `<h2>Done today</h2><div class="list">${done.map(hRow).join("")}</div>` : ""}<div class="btns">${loose(true)}</div>`;
  if (rest.length) h += `<h2>${today ? "Your other workouts" : "Or pick one of your workouts"}</h2><div class="list">${rest.map(d => dayRow(d, "preview")).join("")}</div>`;
  if (S.history.length >= 4 && Date.now() - S.backup > 21 * 864e5) h += `<h2>Backup</h2><div class="list"><button class="row" data-a="export"><div class="g">Keep a copy of your data<span>${S.backup ? "Your last one is over 3 weeks old" : "You haven’t made one yet"}</span></div></button></div>`;
  return h;
}
act.preview = id => { const d = dayOf(id); sheet(d.name, d.items.length ? planRows(d) + `<div class="btns"><button class="btn main" data-a="start:${id}">Start ${esc(d.name)}</button><button class="btn" data-a="day:${id}">Edit</button></div>` : `<p class="soft pad">This workout is still empty.</p><div class="btns"><button class="btn main" data-a="day:${id}">Add exercises</button></div>`); };
const begin = d => { sheetDone = null; if ($("#sheet").open) closeSheet(); startWorkout(d); sel = 0; unlockAudio(); openWorkout(); };
act.start = id => begin(dayOf(id));
act.startfree = () => { begin({ id: null, name: "Quick workout", items: [] }); act.addex(); };
act.resume = () => { unlockAudio(); openWorkout(); };

/* ---------- Trainingsscherm ---------- */
const cur = () => S.active.items[S.active.cur];
const firstOpen = it => { const i = it.sets.findIndex(s => !s.done); return i < 0 ? it.sets.length - 1 : i; };
function openWorkout() { sel = cur() ? firstOpen(cur()) : 0; $("#workout").hidden = false; document.body.style.overflow = "hidden"; drawWorkout(); awake(); tick(); }
act.minimize = () => { $("#workout").hidden = true; document.body.style.overflow = ""; if (lock) lock.release().catch(() => {}); render(); };

function drawWorkout() {
  const a = S.active, it = cur();
  if (!it) { $("#workout").innerHTML = `<div class="wh"><button class="ic" data-a="minimize" aria-label="Minimise">${I.down}</button><p>${esc(a.name)} <span class="soft n" id="el"></span></p><button class="end" data-a="finish">Finish</button></div><div class="empty"><h2>Pick your first exercise</h2><p class="soft">You can add more at any point during your workout.</p><div class="btns"><button class="btn main" data-a="addex">Choose exercise</button></div></div>`; return tick(); }
  const ex = exOf(it.ex), note = S.notes[it.ex];
  $("#workout").innerHTML = `
  <div class="wh"><button class="ic" data-a="minimize" aria-label="Minimise">${I.down}</button><p>${esc(a.name)} <span class="soft n" id="el"></span></p><button class="end" data-a="finish">Finish</button></div>
  <div class="strip">${a.items.map((x, i) => `<button data-a="go:${i}"${i === a.cur ? ' aria-current="true"' : ""}>${esc(exOf(x.ex).name)}<span>${x.sets.map(s => `<i class="${s.done ? "d" : ""}"></i>`).join("")}</span></button>`).join("")}<button class="plus" data-a="addex" aria-label="Add exercise">+</button></div>
  <div class="exn"><h2>${esc(ex.name)}</h2><button class="ic" data-a="exmenu" aria-label="Options for this exercise">${I.more}</button></div>
  <p class="hint">${note ? `<b>${esc(note)}</b><br>` : ""}${lastText(it)}</p>
  <div class="ctl"><div class="stack"><div class="wheel" tabindex="0" role="slider" aria-label="Weight"></div><div class="pin"></div></div>
    <div class="vals"><div class="val"><button class="big" data-a="type:w" aria-label="Type weight"><span id="vw"></span><small>${ex.kind === "lichaam" ? "kg added" : ex.kind === "dumbbell" ? "kg each" : "kg"}</small></button><div class="pm"><button data-a="w:-1" aria-label="Lighter">−</button><button data-a="w:1" aria-label="Heavier">+</button></div>${ex.kind === "stang" ? '<p class="side" id="pl"></p>' : ""}</div>
    <div class="val"><button class="big" data-a="type:r" aria-label="Type reps"><span id="vr"></span><small>reps</small></button><div class="pm"><button data-a="r:-1" aria-label="One rep less">−</button><button data-a="r:1" aria-label="One rep more">+</button></div></div></div></div>
  <div class="sets"></div><div class="rest"></div><button class="btn main go" data-a="done"></button>`;
  const c = $(".strip [aria-current]"); if (c) { const st = $(".strip"); st.scrollLeft = c.offsetLeft - 18; }
  /* Eerst de rest tekenen: de hoogte van de stapel hangt daarvan af */
  drawSets(); drawRest(); buildWheel();
}
function lastText(it) {
  const l = lastTime(it.ex, S.active.dayId);
  if (!l) return esc(it.hint);
  return `Last time ${l.sets.map(s => (s.w ? num(s.w) + "×" : "") + s.r).join(", ")}<br>${esc(it.hint)}`;
}

let grid = [], wi = -1;
const H = 36;
function buildWheel() {
  const it = cur(), ex = exOf(it.ex), step = stepOf(it.ex), w = it.sets[sel].w, max = Math.max(KINDS[ex.kind].max, w);
  grid = []; for (let v = ex.kind === "lichaam" ? 0 : step; v <= max + 1e-6; v += step) grid.push(round(v));
  if (!grid.includes(w)) { grid.push(w); grid.sort((a, b) => a - b); }
  const el = $(".wheel"), pad = Math.max(0, el.clientHeight / 2 - H / 2);
  el.innerHTML = `<div style="height:${pad}px"></div>${grid.map(v => `<div class="slab"><b>${num(v)}</b></div>`).join("")}<div style="height:${pad}px"></div>`;
  wi = -1; el.onscroll = onWheel;
  el.onkeydown = e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); act.w(d); } };
  wheelTo(w);
}
function wheelTo(w) { const i = grid.indexOf(w); if (i < 0) return buildWheel(); $(".wheel").scrollTop = i * H; mark(i); drawVals(); }
function mark(i) {
  if (i === wi) return;
  const s = $$(".slab"), a = Math.min(wi, i), b = Math.max(wi, i);
  for (let k = Math.max(0, a); k <= b; k++) s[k].classList.toggle("lift", k <= i);
  wi = i;
}
function onWheel() {
  const i = Math.max(0, Math.min(grid.length - 1, Math.round($(".wheel").scrollTop / H)));
  if (i === wi) return; mark(i); setW(grid[i]);
}
/* Een nieuw gewicht geldt ook voor de sets die nog komen */
function setW(w) {
  const it = cur(), s = it.sets[sel], was = s.w; s.w = w;
  if (!s.done && !s.warm) for (let k = sel + 1; k < it.sets.length; k++) if (!it.sets[k].done && it.sets[k].w === was) it.sets[k].w = w;
  save(); drawVals(); drawSets();
}
function drawVals() {
  const it = cur(), s = it.sets[sel]; $("#vw").textContent = num(s.w); $("#vr").textContent = s.r;
  const wh = $(".wheel"); wh.setAttribute("aria-valuenow", s.w); wh.setAttribute("aria-valuetext", num(s.w) + " kg");
  const p = $("#pl"); if (p) { const q = plates(s.w); p.textContent = !q ? `Lighter than the bar (${num(S.bar)} kg)` : q.out.length ? `Per side ${q.out.map(num).join(" + ")}${q.rest ? `, ${num(q.rest)} left over` : ""}` : "Just the bar"; }
}
act.w = d => { const i = Math.max(0, Math.min(grid.length - 1, wi + +d)); mark(i); $(".wheel").scrollTop = i * H; setW(grid[i]); };
act.r = d => { const s = cur().sets[sel]; s.r = Math.max(1, s.r + +d); save(); drawVals(); drawSets(); };
act.type = k => {
  const s = cur().sets[sel];
  sheet(k === "w" ? "Weight" : "Reps", `<form id="tf"><input class="in bigin" id="ti" inputmode="${k === "w" ? "decimal" : "numeric"}" value="${num(s[k])}" aria-label="${k === "w" ? "Weight in kg" : "Reps"}"><div class="btns"><button class="btn main">Done</button></div></form>`);
  $("#ti").focus(); $("#ti").select();
  $("#tf").onsubmit = e => { e.preventDefault(); const n = parseNum($("#ti").value); if (n === null || n < 0 || n > 1000) return $("#ti").select();
    closeSheet(); if (k === "w") { setW(round(n)); buildWheel(); } else { s.r = Math.max(1, Math.round(n)); save(); drawVals(); drawSets(); } };
};

function drawSets() {
  const a = S.active, it = cur();
  $(".sets").innerHTML = it.sets.map((s, i) => `<button class="${s.done ? "d" : ""}${i === sel ? " s" : ""}" data-a="sel:${i}" aria-label="Set ${i + 1}${s.done ? ", done" : ""}">${s.w ? num(s.w) : "–"}<span>${s.warm ? "wu " : "× "}${s.r}</span></button>`).join("") + `<button class="add" data-a="addset" aria-label="Add set">+</button>`;
  const allDone = it.sets.every(s => s.done), s = it.sets[sel], nx = nextEx(), go = $(".go");
  const label = s.warm ? "Warm-up" : "Set " + (it.sets.slice(0, sel + 1).filter(x => !x.warm).length);
  go.textContent = allDone ? (nx < 0 ? "Finish workout" : "Next: " + exOf(a.items[nx].ex).name) : s.done ? "Back to open set" : label + " done";
  $$(".strip button:not(.plus)")[a.cur].querySelector("span").innerHTML = it.sets.map(s => `<i class="${s.done ? "d" : ""}"></i>`).join("");
}
function nextEx() { const a = S.active, n = a.items.length; for (let k = 1; k < n; k++) { const i = (a.cur + k) % n; if (a.items[i].sets.some(s => !s.done)) return i; } return -1; }
act.sel = i => { sel = +i; wheelTo(cur().sets[sel].w); drawSets(); };
act.go = i => { S.active.cur = +i; save(); sel = firstOpen(cur()); drawWorkout(); };
act.addset = () => { const it = cur(), l = it.sets[it.sets.length - 1]; it.sets.push({ w: l.w, r: l.r, done: false, warm: false }); sel = firstOpen(it); save(); wheelTo(it.sets[sel].w); drawSets(); const q = $(".sets"); q.scrollLeft = q.scrollWidth; };
act.done = () => {
  const a = S.active, it = cur(), s = it.sets[sel]; unlockAudio();
  if (it.sets.every(x => x.done)) { const n = nextEx(); return n < 0 ? act.finish() : act.go(n); }
  if (s.done) return act.sel(firstOpen(it));
  s.pr = isRecord(it.ex, s); s.done = true; a.last = Date.now();
  const st = $(".stack"); st.classList.remove("rep"); void st.offsetWidth; st.classList.add("rep");
  if (s.pr) toast(`New record: ${s.w ? num(s.w) + " kg × " : ""}${s.r}`, null, true);
  const left = it.sets.some(x => !x.done);
  if (S.autoRest && (left || nextEx() >= 0)) { const sec = s.warm ? Math.min(60, it.rest) : it.rest; a.rest = { end: Date.now() + sec * 1000, total: sec }; } else a.rest = null;
  save();
  if (left) { sel = firstOpen(it); setTimeout(() => { if (S.active && cur() === it && !$("#workout").hidden) wheelTo(it.sets[sel].w); }, 760); drawVals(); }
  drawSets(); drawRest();
};

/* ---------- Rusttimer ---------- */
function drawRest() {
  const r = S.active.rest, el = $(".rest"); if (!el) return;
  el.className = "rest" + (r ? " on" : "");
  el.innerHTML = r ? `<div class="fill"></div><span class="t" role="timer"></span><button data-a="rest:-15" aria-label="15 seconds less">−15</button><button data-a="rest:15" aria-label="15 seconds more">+15</button><button data-a="rest:0">Skip</button>` : `${S.autoRest ? `<span>Rest after this set: ${clock(cur().rest)}</span>` : `<button style="padding-left:0" data-a="restnow">Start ${clock(cur().rest)} rest</button>`}`;
  tick();
}
act.restnow = () => { const s = cur().rest; unlockAudio(); S.active.rest = { end: Date.now() + s * 1000, total: s }; save(); drawRest(); };
act.rest = d => { const r = S.active.rest; if (!r) return; if (+d) { r.end += d * 1000; r.total = Math.max(r.total, (r.end - Date.now()) / 1000); } if (!+d || r.end <= Date.now()) S.active.rest = null; save(); drawRest(); };
function tick() {
  if (!S.active || $("#workout").hidden) return;
  const el = $("#el"); if (el) el.textContent = clock((Date.now() - S.active.start) / 1000);
  const r = S.active.rest; if (!r || !$(".rest .t")) return;
  const left = (r.end - Date.now()) / 1000;
  if (left <= 0) { if (left > -3) beep(); S.active.rest = null; save(); return drawRest(); }
  $(".rest .t").textContent = clock(Math.ceil(left)); $(".rest .fill").style.transform = `scaleX(${Math.min(1, left / r.total)})`;
}
setInterval(() => { if (S.active && $("#workout").hidden && S.active.rest && S.active.rest.end < Date.now()) { if (Date.now() - S.active.rest.end < 3000) beep(); S.active.rest = null; save(); } tick(); }, 250);

let ac, lock;
function unlockAudio() { if (!S.sound) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== "running") ac.resume(); } catch (e) {} }
function beep() {
  if (navigator.vibrate) navigator.vibrate([150, 80, 150]);
  if (!S.sound || !ac) return;
  [0, .22, .44].forEach((t, i) => { const o = ac.createOscillator(), g = ac.createGain(), at = ac.currentTime + t; o.frequency.value = i === 2 ? 1175 : 880; g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(.5, at + .02); g.gain.exponentialRampToValueAtTime(.0001, at + .2); o.connect(g).connect(ac.destination); o.start(at); o.stop(at + .22); });
}
async function awake() { if (S.awake) try { lock = await navigator.wakeLock.request("screen"); } catch (e) {} }
document.addEventListener("visibilitychange", () => { if (document.hidden) return; if (S.active && !$("#workout").hidden) { awake(); tick(); } else if (!$("#sheet").open) render(); });
addEventListener("resize", () => { if (S.active && !$("#workout").hidden && !$("#sheet").open && cur()) buildWheel(); });

/* ---------- Opties tijdens de training ---------- */
act.exmenu = () => {
  const it = cur(), s = it.sets[sel];
  sheet(exOf(it.ex).name, `<h3>Note, such as your seat setting</h3><textarea class="in" rows="2" data-i="note:${it.ex}" placeholder="For example: seat on 4, back pad on 2">${esc(S.notes[it.ex])}</textarea>
  <h3>Set ${sel + 1}</h3><div class="list"><button class="row" data-a="warm"><div class="g">${s.warm ? "Make this a working set" : "Make this a warm-up"}<span>Warm-ups don’t count towards records or volume</span></div></button>${s.done ? '<button class="row" data-a="undone"><div class="g">Mark as not done</div></button>' : ""}${it.sets.length > 1 ? '<button class="row" data-a="delset"><div class="g">Delete this set</div></button>' : ""}</div>
  <h3>Rest between sets</h3><div class="seg">${[45, 60, 75, 90, 120, 150, 180, 240].map(x => `<button data-a="setrest:${x}" aria-pressed="${it.rest === x}">${clock(x)}</button>`).join("")}</div>
  <h3>Weight step, in kg</h3>${stepSeg(it.ex)}
  <h3>Exercise</h3><div class="list"><button class="row" data-a="swap"><div class="g">Swap for another<span>Only for this workout, handy when the machine is taken</span></div><i class="chev"></i></button><button class="row" data-a="later"><div class="g">Move to the end</div></button><button class="row" data-a="addex"><div class="g">Add an exercise</div><i class="chev"></i></button><button class="row" data-a="ex:${it.ex}"><div class="g">View progress</div><i class="chev"></i></button>${S.active.items.length > 1 ? '<button class="row" data-a="skipex"><div class="g" style="color:var(--bad)">Remove from this workout</div></button>' : ""}</div>`,
  () => { if (S.active && !$("#workout").hidden) drawWorkout(); });
};
const stepSeg = ex => `<div class="seg">${[1, 1.25, 2, 2.5, 5, 7.5, 10].map(x => `<button data-a="step:${ex}:${x}" aria-pressed="${stepOf(ex) === x}">${num(x)}</button>`).join("")}</div>`;
const press = b => { $$("button", b.parentNode).forEach(x => x.setAttribute("aria-pressed", x === b)); };
act.note = (v, ex) => { if (v.trim()) S.notes[ex] = v.trim(); else delete S.notes[ex]; save(); };
act.step = (ex, x, b) => { S.steps[ex] = +x; save(); press(b); };
act.setrest = (x, b) => { const it = cur(); it.rest = +x; const d = S.program.find(d => d.id === S.active.dayId), p = d && d.items.find(i => i.ex === it.ex); if (p) p.rest = +x; save(); press(b); };
act.warm = () => { const s = cur().sets[sel]; s.warm = !s.warm; if (s.warm) s.pr = false; save(); closeSheet(); };
act.undone = () => { const s = cur().sets[sel]; s.done = false; s.pr = false; save(); closeSheet(); };
act.delset = () => { const it = cur(); it.sets.splice(sel, 1); sel = firstOpen(it); save(); closeSheet(); };
act.later = () => { const a = S.active, [x] = a.items.splice(a.cur, 1); a.items.push(x); a.cur = Math.min(a.cur, a.items.length - 1); sel = firstOpen(cur()); save(); closeSheet(); };
act.skipex = () => { const a = S.active; a.items.splice(a.cur, 1); a.cur = Math.min(a.cur, a.items.length - 1); sel = firstOpen(cur()); save(); closeSheet(); };
act.swap = () => { const it = cur(); picker("Swap exercise", exOf(it.ex).m, id => { const n = { ex: id, lo: it.lo, hi: it.hi, rest: it.rest }, p = plan({ ...n, sets: it.sets.length }, S.active.dayId), dn = it.sets.filter(s => s.done);
  const neu = { ...n, hint: p.text, sets: p.sets }; if (dn.length) { it.sets = dn; neu.sets = p.sets.slice(dn.length); if (!neu.sets.length) neu.sets = [p.sets[0]]; S.active.items.splice(S.active.cur + 1, 0, neu); S.active.cur++; } else S.active.items[S.active.cur] = neu;
  sel = 0; save(); closeSheet(); }); };
act.addex = () => picker("Add exercise", null, id => { const { sets, ...d } = S.def, n = { ex: id, ...d }, p = plan({ ...n, sets }, S.active.dayId); S.active.items.push({ ...n, hint: p.text, sets: p.sets }); S.active.cur = S.active.items.length - 1; sel = 0; save(); closeSheet(); drawWorkout(); });

/* ---------- Oefening kiezen ---------- */
let pickCb, pickM;
function picker(title, m, cb) {
  pickCb = cb; pickM = m; const keep = sheetDone;
  sheet(title, `<input class="in" type="search" placeholder="Search by name or muscle" data-i="find" aria-label="Search exercises"><div id="pl2"></div><div class="btns"><button class="btn" data-a="newex">Create your own exercise</button></div>`, keep);
  act.find("");
}
act.find = v => {
  const q = v.trim().toLowerCase(), l = allEx().filter(e => !q || (e.name + " " + e.m).toLowerCase().includes(q));
  const ms = [...MUSCLES].sort((a, b) => (b === pickM) - (a === pickM));
  $("#pl2").innerHTML = ms.map(m => { const x = l.filter(e => e.m === m); return x.length ? `<h3>${m}</h3><div class="list">${x.map(e => `<button class="row" data-a="picked:${e.id}"><div class="g">${esc(e.name)}<span>${KINDS[e.kind].name}</span></div></button>`).join("")}</div>` : ""; }).join("") || '<p class="pad soft">Nothing found. Create your own exercise below.</p>';
};
act.picked = id => pickCb(id);
act.newex = () => {
  const keep = sheetDone;
  sheet("Your own exercise", `<form id="nf"><h3>Name</h3><input class="in" id="nn" maxlength="50" required><h3>Muscle group</h3><select class="in" id="nm">${MUSCLES.map(m => `<option${m === pickM ? " selected" : ""}>${m}</option>`).join("")}</select><h3>Type</h3><select class="in" id="nk">${Object.entries(KINDS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join("")}</select><div class="btns"><button class="btn main">Save exercise</button></div></form>`, keep);
  $("#nf").onsubmit = e => { e.preventDefault(); const n = $("#nn").value.trim(); if (!n) return; const k = $("#nk").value, x = { id: "c" + uid(), name: n, m: $("#nm").value, sec: [], kind: k, step: KINDS[k].step }; S.custom.push(x); save(); pickCb(x.id); };
};

/* ---------- Afronden ---------- */
act.finish = () => {
  const a = S.active, n = a.items.flatMap(i => i.sets), d = n.filter(s => s.done).length;
  if (!n.length) { S.active = null; save(); return act.minimize(); }
  if (d === n.length) return endIt();
  sheet("Finish workout?", `<p class="soft pad">You did ${d} of ${n.length} sets. ${d ? "Open sets won’t be saved." : "There is nothing to save yet."}</p><div class="btns">${d ? '<button class="btn main" data-a="endnow">Finish and save</button>' : ""}<button class="btn" data-a="close">Keep going</button><button class="btn bad" data-a="discard">${d ? "Discard without saving" : "Stop workout"}</button></div>`);
};
act.endnow = () => endIt();
act.discard = () => { const a = S.active; S.active = null; save(); closeSheet(); act.minimize(); toast("Workout discarded", () => { S.active = a; save(); render(); }); };
function endIt() {
  const last = S.active.last, h = finishWorkout(); if (h && last && Date.now() - last > 12e5) { h.end = last; save(); }
  sheetDone = null; if ($("#sheet").open) closeSheet(); tab = "train"; act.minimize(); scrollTo(0, 0);
  if (h) sheet(h.name + " done", detail(h) + `<div class="btns"><button class="btn main" data-a="close">Done</button>${h.dayId ? "" : asDay(h)}</div>`);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

/* ---------- Logboek ---------- */
const mins = h => Math.max(1, Math.round((h.end - h.start) / 60000));
const prs = h => h.items.reduce((a, i) => a + i.sets.filter(s => s.pr).length, 0);
const ton = v => v >= 10000 ? num(Math.round(v / 100) / 10) + " t" : num(Math.round(v)) + " kg";
const hRow = h => `<button class="row" data-a="hist:${h.id}"><div class="g">${esc(h.name)}${prs(h) ? ` <b class="tag">${cnt(prs(h), "record", "records")}</b>` : ""}<span>${date(h.start)}, ${mins(h)} min, ${cnt(setCount(h), "set", "sets")}</span></div><div class="n">${volume(h) ? ton(volume(h)) : ""}</div><i class="chev"></i></button>`;
let month = null;
const extras = k => ({ m: MEAS.filter(m => measList(m.id).some(x => x.d === k)), p: PH.filter(p => p.d === k) });
function vLog() {
  const now = new Date(); month ||= new Date(now.getFullYear(), now.getMonth(), 1);
  const y = month.getFullYear(), mo = month.getMonth(), n = new Date(y, mo + 1, 0).getDate(), off = (month.getDay() + 6) % 7, t = dayKey(now);
  const l = S.history.filter(h => { const d = new Date(h.start); return d.getFullYear() === y && d.getMonth() === mo; }).sort((a, b) => b.start - a.start);
  let c = "<i></i>".repeat(off);
  for (let d = 1; d <= n; d++) { const k = dayKey(new Date(y, mo, d)), h = l.some(x => dayKey(x.start) === k), e = extras(k), x = e.m.length || e.p.length;
    c += `<button data-a="logday:${k}" class="${h ? "done" : ""}${k === t ? " now" : ""}"${h || x ? "" : " disabled"} aria-label="${d} ${date(month, { month: "long" })}${h ? ", trained" : ""}${x ? ", measurement or photo" : ""}">${d}${x ? "<em></em>" : ""}</button>`; }
  const time = l.reduce((a, h) => a + mins(h), 0);
  return `<div class="head"><h1>Log</h1></div><div class="list pad"><div class="mh"><button class="ic" data-a="month:-1" aria-label="Previous month">${I.left}</button><strong>${cap(date(month, { month: "long", year: "numeric" }))}</strong><button class="ic" data-a="month:1" aria-label="Next month"${y === now.getFullYear() && mo === now.getMonth() ? " disabled" : ""}>${I.right}</button></div>
  <div class="cal">${["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map(d => `<span>${d}</span>`).join("")}${c}</div></div>
  <p class="soft small" style="margin:8px 4px 0">A filled day is a workout. A yellow mark is a measurement or photo.</p>
  ${l.length ? `<h2>${cnt(l.length, "workout", "workouts")}, ${time >= 60 ? num(Math.round(time / 6) / 10) + " hours" : time + " minutes"}</h2><div class="list">${l.map(hRow).join("")}</div>` : `<h2>No workouts</h2><p class="soft" style="margin:0 4px">${S.history.length ? "You didn’t log anything this month." : "Every workout you finish shows up here on its day."}</p>`}`;
}
act.month = d => { month = new Date(month.getFullYear(), month.getMonth() + +d, 1); render(); };
act.logday = k => { const h = S.history.filter(x => dayKey(x.start) === k), e = extras(k); if (h.length === 1 && !e.m.length && !e.p.length) return act.hist(h[0].id);
  sheet(cap(date(fromKey(k), { weekday: "long", day: "numeric", month: "long" })), (h.length ? `<div class="list">${h.map(hRow).join("")}</div>` : "") + (e.m.length ? `<h3>Measurements</h3><div class="list">${e.m.map(m => `<div class="row"><div class="g">${m.name}</div><div class="n">${num(measList(m.id).find(x => x.d === k).v)} ${m.unit}</div></div>`).join("")}</div>` : "") + (e.p.length ? `<h3>Photos</h3>${phGrid(e.p)}` : "")); };
function detail(h) {
  const prev = h.dayId && S.history.filter(x => x.dayId === h.dayId && x.start < h.start).sort((a, b) => b.start - a.start)[0];
  const dv = prev ? volume(h) - volume(prev) : 0;
  return `<div class="stats"><div><b>${mins(h)}</b><span>${mins(h) === 1 ? "minute" : "minutes"}</span></div><div><b>${setCount(h)}</b><span>${setCount(h) === 1 ? "set" : "sets"}</span></div><div><b>${ton(volume(h))}</b><span>lifted</span></div></div>
  ${prev ? `<p class="soft small" style="margin:0 4px 16px">${dv === 0 ? "Same as" : `${ton(Math.abs(dv))} ${dv > 0 ? "more" : "less"} than`} your last ${esc(h.name)}</p>` : ""}
  <div class="list">${h.items.map(it => `<button class="row" data-a="ex:${it.ex}"><div class="g">${esc(exOf(it.ex).name)}${it.sets.some(s => s.pr) ? ' <b class="tag">record</b>' : ""}<span>${setsText(it.sets)}</span></div><i class="chev"></i></button>`).join("")}</div>`;
}
const setsText = s => s.map(x => `${x.w ? num(x.w) + "×" : ""}${x.r}${x.warm ? " (warm)" : ""}`).join(", ");
const asDay = h => `<button class="btn" data-a="keep:${h.id}">Save as my workout</button>`;
act.keep = id => { const h = S.history.find(x => x.id === id), d = { id: "d" + uid(), name: h.name === "Quick workout" ? "My workout" : h.name, day: null, items: h.items.map(i => { const w = work(i.sets), r = w.map(s => s.r); return { ex: i.ex, sets: Math.max(1, w.length), lo: r.length ? Math.min(...r) : S.def.lo, hi: r.length ? Math.max(Math.max(...r), Math.min(...r) + 2) : S.def.hi, rest: S.def.rest }; }) };
  S.program.push(d); h.dayId = d.id; save(); act.day(d.id); toast("Saved to your workouts"); };
act.hist = id => { const h = S.history.find(x => x.id === id); sheet(h.name, `<p class="soft" style="margin:0 4px 14px">${cap(date(h.start, { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }))}</p>` + detail(h) + `<div class="btns">${h.dayId && dayOf(h.dayId) ? "" : asDay(h)}<button class="btn bad" data-a="delhist:${id}">Delete workout</button></div>`); };
act.delhist = id => { const i = S.history.findIndex(x => x.id === id), [h] = S.history.splice(i, 1); save(); closeSheet(); render(); toast("Workout deleted", () => { S.history.splice(i, 0, h); save(); render(); }); };

/* ---------- Oefeningen ---------- */
let exQ = "", exM = "";
function vEx() {
  return `<div class="head"><h1>Exercises</h1></div><input class="in" type="search" placeholder="Search by name or muscle" value="${esc(exQ)}" data-i="exq" aria-label="Search exercises">
  <div class="chips">${["", ...MUSCLES].map(m => `<button data-a="exm:${m}" aria-pressed="${m === exM}">${m || "All"}</button>`).join("")}</div><div id="exl">${exList()}</div><div class="btns"><button class="btn" data-a="ownex">Create your own exercise</button></div>`;
}
function exList() {
  const q = exQ.trim().toLowerCase(), l = allEx().filter(e => (!exM || e.m === exM || e.sec.includes(exM)) && (!q || (e.name + " " + e.m).toLowerCase().includes(q)));
  return MUSCLES.map(m => { const x = l.filter(e => e.m === m); return x.length ? `<h2>${m}</h2><div class="list">${x.map(e => { const s = sessions(e.id), r = s.length && records(e.id, s);
    return `<button class="row" data-a="ex:${e.id}"><div class="g">${esc(e.name)}<span>${KINDS[e.kind].name}</span></div>${r ? `<div class="n">${r.w.w ? num(r.w.w) + "×" + r.w.r : r.r.r + " reps"}</div>` : ""}<i class="chev"></i></button>`; }).join("")}</div>` : ""; }).join("") || '<p class="pad soft">Nothing found. Create your own exercise below.</p>';
}
act.exq = v => { exQ = v; $("#exl").innerHTML = exList(); };
act.exm = (m, b) => { exM = m; $$(".chips button").forEach(x => x.setAttribute("aria-pressed", x === b)); $("#exl").innerHTML = exList(); };
act.ownex = () => { pickM = exM; pickCb = id => { render(); act.ex(id); }; act.newex(); };
act.delex = id => { const e = S.custom.find(x => x.id === id); e.gone = true; save(); closeSheet(); render(); toast("Exercise deleted", () => { delete e.gone; save(); render(); }); };
act.ex = id => {
  const e = exOf(id), s = sessions(id), r = s.length && records(id, s), body = !r || !r.w.w, g = S.goals[id], inW = S.active && !$("#workout").hidden;
  const line = f => [...s].reverse().map(x => ({ t: x.start, v: f(x.sets) }));
  const heavy = line(z => Math.max(...z.map(y => body ? y.r : y.w))), est1 = line(z => Math.round(Math.max(...z.map(e1rm))));
  sheet(e.name, `<p class="soft" style="margin:0 4px 14px">${e.m}${e.sec.length ? ", also " + e.sec.join(" and ").toLowerCase() : ""}. ${KINDS[e.kind].name}.</p>
  ${r ? `<div class="stats">${body ? "" : `<div><b>${num(r.w.w)}×${r.w.r}</b><span>heaviest set</span></div><div><b>${num(Math.round(e1rm(r.e)))} kg</b><span>estimated max</span></div>`}<div><b>${s.length}</b><span>times done</span></div></div>` : ""}
  ${HOW[id] ? `<h3>How to do it</h3><ol class="how">${HOW[id].map(x => `<li>${x}</li>`).join("")}</ol><a class="row list yt" href="https://www.youtube.com/results?search_query=${encodeURIComponent(e.name + " proper form")}" target="_blank" rel="noopener"><div class="g">Find a video on YouTube</div><i class="chev"></i></a>` : ""}
  ${heavy.length > 1 ? `<h3>${body ? "Most reps in a set" : "Heaviest set"}</h3>` + chart(heavy, body ? "reps" : "kg", body ? null : g) + (body ? "" : `<h3>Estimated one-rep max</h3>` + chart(est1, "kg")) : ""}
  ${body && r ? "" : `<h3>Goal in kg</h3><input class="in" inputmode="decimal" placeholder="Optional" value="${g ? num(g) : ""}" data-i="goal:${id}" aria-label="Goal in kg">`}
  <h3>Note</h3><textarea class="in" rows="2" data-i="note:${id}" placeholder="For example: seat on 4, back pad on 2">${esc(S.notes[id])}</textarea>
  <h3>Weight step, in kg</h3>${stepSeg(id)}
  ${s.length ? `<h3>Previous sessions</h3><div class="list">${s.slice(0, 20).map(x => `<div class="row"><div class="g">${setsText(x.sets)}<span>${date(x.start)}</span></div></div>`).join("")}</div>` : ""}
  ${S.custom.some(x => x.id === id) && !inW ? `<div class="btns"><button class="btn bad" data-a="delex:${id}">Delete this exercise</button></div>` : ""}`, inW ? () => { if (S.active) drawWorkout(); } : render);
};
act.goal = (v, id) => { const n = parseNum(v); if (n > 0) S.goals[id] = n; else delete S.goals[id]; save(); };

/* ---------- Voortgang ---------- */
const phGrid = l => `<div class="ph">${l.map(p => `<button data-a="photo:${p.id}"><img src="${p.th}" alt="Photo, ${POSES[p.pose].toLowerCase()}">${date(fromKey(p.d), { day: "numeric", month: "short", year: "numeric" })}</button>`).join("")}</div>`;
const diff = (id, u) => { const l = measList(id); if (l.length < 2) return ""; const x = round(l.at(-1).v - l[0].v); return `, ${x === 0 ? "no change" : `${num(Math.abs(x))} ${u} ${x > 0 ? "up" : "down"}`} since ${date(fromKey(l[0].d), { day: "numeric", month: "short" })}`; };
function vProg() {
  const w0 = weekStart(Date.now()), ms = muscleSets(+w0, +addDays(w0, 7)), has = MEAS.filter(m => measLast(m.id)), w = measList("weight");
  const gs = Object.keys(S.goals).filter(id => sessions(id).length);
  return `<div class="head"><h1>Progress</h1></div><div class="btns two" style="margin-top:0"><button class="btn main" data-a="measure">Add stats</button><label class="btn">Add photo<input type="file" accept="image/*" multiple id="phin"></label></div>
  <h2>Measurements</h2>${w.length > 1 ? chart(w.map(b => ({ t: +fromKey(b.d), v: b.v })), "kg", S.mgoals.weight) + '<div style="height:10px"></div>' : ""}${has.length ? `<div class="list">${has.map(m => { const l = measLast(m.id); return `<button class="row" data-a="meas:${m.id}"><div class="g">${m.name}<span>${date(fromKey(l.d), { day: "numeric", month: "short" })}${diff(m.id, m.unit)}</span></div><div class="n">${num(l.v)} ${m.unit}</div><i class="chev"></i></button>`; }).join("")}</div>` : '<p class="soft" style="margin:0 4px">Enter your weight, height and sizes to see how they change over time.</p>'}
  <h2>Photos</h2>${PH.length ? phGrid(PH.slice(0, 6)) + `<div class="btns two">${PH.length > 6 ? '<button class="btn" data-a="allph">All photos</button>' : ""}${PH.length > 1 ? '<button class="btn" data-a="compare">Compare</button>' : ""}</div>` : '<p class="soft" style="margin:0 4px">Take a front, side and back photo now and then. Each one is dated, and they stay on your phone.</p>'}
  <h2>Sets this week</h2><div class="list pad">${MUSCLES.map(m => `<div class="mus"><span>${m === "Rear delts" ? "Rear delts" : m}</span><div class="tr"><em></em><i style="width:${Math.min(100, ms[m] * 4)}%"></i></div><b>${num(ms[m])}</b></div>`).join("")}</div>
  <p class="soft small" style="margin:8px 4px 0">The grey band is 10 to 20 sets, a common guideline for growth. Supporting muscles count as half.</p>
  ${gs.length ? `<h2>Strength goals</h2><div class="list">${gs.map(id => { const r = records(id); return `<button class="row" data-a="ex:${id}"><div class="g">${esc(exOf(id).name)}<span>Goal ${num(S.goals[id])} kg</span></div><div class="n">${num(r.w.w)} kg</div><i class="chev"></i></button>`; }).join("")}</div>` : ""}`;
}
act.measure = () => {
  sheet("Add stats", `<form id="mf"><h3 style="margin-top:0">Date</h3><input class="in" type="date" id="md" value="${dayKey(Date.now())}" max="${dayKey(Date.now())}" required><h3>Fill in what you measured</h3><div class="list">${MEAS.map(m => { const l = measLast(m.id); return `<label class="row"><div class="g">${m.name}</div><input class="mi" inputmode="decimal" data-m="${m.id}" placeholder="${l ? num(l.v) : "–"}"><span class="soft un">${m.unit}</span></label>`; }).join("")}</div><div class="btns"><button class="btn main">Save</button></div></form>`);
  $("#mf").onsubmit = e => { e.preventDefault(); const d = $("#md").value; let n = 0;
    for (const i of $$(".mi")) { if (!i.value.trim()) continue; const v = parseNum(i.value); if (!(v > 0 && v < 400)) { i.focus(); return toast("That number doesn’t look right"); } setMeas(i.dataset.m, d, round(v)); n++; }
    if (!n || !d) return toast("Enter at least one measurement"); save(); closeSheet(); render(); toast("Measurement saved"); };
};
act.meas = id => { const m = MEAS.find(x => x.id === id), l = measList(id), g = S.mgoals[id];
  sheet(m.name, `${l.length > 1 ? chart(l.map(x => ({ t: +fromKey(x.d), v: x.v })), m.unit, g) : ""}<h3>Goal in ${m.unit}</h3><input class="in" inputmode="decimal" placeholder="Optional" value="${g ? num(g) : ""}" data-i="mgoal:${id}" aria-label="Goal"><h3>All measurements</h3><div class="list">${[...l].reverse().map(x => `<div class="row"><div class="g">${date(fromKey(x.d), { day: "numeric", month: "long", year: "numeric" })}</div><div class="n">${num(x.v)} ${m.unit}</div><button class="ic" data-a="delmeas:${id}:${x.d}" aria-label="Delete">${I.x}</button></div>`).join("")}</div>`, render); };
act.mgoal = (v, id) => { const n = parseNum(v); if (n > 0) S.mgoals[id] = n; else delete S.mgoals[id]; save(); };
act.delmeas = (id, d) => { const o = S.meas[id]; S.meas[id] = o.filter(x => x.d !== d); save(); if (S.meas[id].length) act.meas(id); else closeSheet(); toast("Measurement deleted", () => { S.meas[id] = o; save(); if ($("#sheet").open) closeSheet(); render(); }); };

/* Foto’s */
async function shrink(src, max, q) {
  const r = Math.min(1, max / Math.max(src.naturalWidth, src.naturalHeight)), c = document.createElement("canvas"); c.width = Math.round(src.naturalWidth * r); c.height = Math.round(src.naturalHeight * r);
  c.getContext("2d").drawImage(src, 0, 0, c.width, c.height); return q === "url" ? c.toDataURL("image/jpeg", .75) : new Promise(ok => c.toBlob(ok, "image/jpeg", q));
}
async function addPhotos(files) {
  let n = 0, last; toast("Processing photos");
  for (const f of files) try {
    const u = URL.createObjectURL(f), im = new Image(); im.src = u; await im.decode();
    const d = exifDate(await f.slice(0, 262144).arrayBuffer()) || dayKey(Math.min(Date.now(), f.lastModified || Date.now()));
    const big = await shrink(im, 1600, .85), th = await shrink(im, 360, "url"); URL.revokeObjectURL(u);
    last = { id: uid(), d, pose: 0, th }; await putPhoto(last, await big.arrayBuffer()); n++;
  } catch (e) {}
  render(); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  toast(n === files.length ? `${cnt(n, "photo", "photos")} saved` : n ? `${n} of ${files.length} photos saved` : "Couldn’t save the photo. Check if your phone has space left."); if (n === 1) act.photo(last.id);
}
document.addEventListener("change", e => { if (e.target.id === "phin" && e.target.files.length) addPhotos([...e.target.files]); });
const urls = {};
async function photoUrl(id) { return urls[id] ||= URL.createObjectURL(new Blob([await photoBuf(id)], { type: "image/jpeg" })); }
async function fill(img, id) { const p = PH.find(x => x.id === id); img.src = p.th; try { const u = await photoUrl(id); if (img.dataset.id === id) img.src = u; } catch (e) {} }
act.photo = id => { const p = PH.find(x => x.id === id);
  sheet(date(fromKey(p.d), { day: "numeric", month: "long", year: "numeric" }), `<img class="full" data-id="${id}" alt="Progress photo"><h3>Photo date</h3><input class="in" type="date" id="pd" value="${p.d}" max="${dayKey(Date.now())}"><h3>Angle</h3><div class="seg">${POSES.map((x, i) => `<button data-a="pose:${id}:${i}" aria-pressed="${p.pose === i}">${x}</button>`).join("")}</div><div class="btns"><button class="btn main" data-a="close">Done</button><button class="btn bad" data-a="delph:${id}">Delete photo</button></div>`, render);
  fill($(".full"), id); $("#pd").onchange = async e => { if (!e.target.value) return; p.d = e.target.value; await putPhoto(p); $(".sh h2").textContent = date(fromKey(p.d), { day: "numeric", month: "long", year: "numeric" }); }; };
act.pose = async (id, i, b) => { const p = PH.find(x => x.id === id); p.pose = +i; press(b); await putPhoto(p); };
act.delph = async (id, b) => { if (!b.dataset.ok) { b.dataset.ok = 1; b.textContent = "Tap again to delete"; return; } await dropPhoto(id); closeSheet(); render(); toast("Photo deleted"); };
act.allph = () => sheet("Photos", phGrid(PH));
let cmp = [];
act.compare = () => { const b = PH[0], a = [...PH].reverse().find(p => p.pose === b.pose && p.id !== b.id) || PH.at(-1); cmp = [a.id, b.id];
  const opt = s => [...PH].reverse().map(p => `<option value="${p.id}"${p.id === s ? " selected" : ""}>${date(fromKey(p.d), { day: "numeric", month: "short", year: "numeric" })}, ${POSES[p.pose].toLowerCase()}</option>`).join("");
  sheet("Compare", `<div class="cmp">${[0, 1].map(i => `<div><img alt="${i ? "After" : "Before"} photo"><select class="in" data-c="${i}" aria-label="Choose photo">${opt(cmp[i])}</select><p class="soft small"></p></div>`).join("")}</div>`);
  const show = i => { const im = $$(".cmp img")[i], p = PH.find(x => x.id === cmp[i]); im.dataset.id = p.id; fill(im, p.id); const w = measList("weight").filter(x => x.d <= p.d).at(-1); $$(".cmp p")[i].textContent = w ? num(w.v) + " kg" : ""; };
  show(0); show(1); $$(".cmp select").forEach(s => s.onchange = () => { cmp[+s.dataset.c] = s.value; show(+s.dataset.c); }); };

function chart(p, unit, goal) {
  const W = 330, Ht = 150, L = 4, R = 38, T = 10, B = 22, vs = p.map(x => x.v).concat(goal || []);
  let lo = Math.min(...vs), hi = Math.max(...vs); const span = Math.max(hi - lo, 4), st = [1, 2, 5, 10, 20, 50, 100].find(x => span / x <= 4) || 200;
  lo = Math.floor(lo / st) * st; hi = Math.ceil(hi / st) * st; if (hi === lo) hi += st;
  const t0 = p[0].t, t1 = p[p.length - 1].t || t0 + 1, X = t => L + (t - t0) / Math.max(1, t1 - t0) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (Ht - T - B);
  let gl = ""; for (let v = lo; v <= hi; v += st) gl += `<line x1="0" x2="${W - R + 6}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${W}" y="${Y(v) + 4}" text-anchor="end">${num(v)}</text>`;
  const pts = p.map(x => ({ x: X(x.t), y: Y(x.v), l: num(x.v) + " " + unit, d: date(x.t, { day: "numeric", month: "short", year: "numeric" }) })), e = pts[pts.length - 1], sd = t => date(t, { day: "numeric", month: "short" });
  return `<div class="chart" data-p='${JSON.stringify(pts)}'><p><b>${e.l}</b><span class="soft small">${e.d}</span></p><svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="Change from ${pts[0].l} to ${e.l}">${gl}
  ${goal ? `<line x1="0" x2="${W - R + 6}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="5 4"/><text x="4" y="${Y(goal) < 24 ? Y(goal) + 15 : Y(goal) - 6}" style="fill:var(--ink)">goal</text>` : ""}
  <polyline points="${pts.map(q => q.x.toFixed(1) + "," + q.y.toFixed(1)).join(" ")}" fill="none" stroke="var(--chart)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
  <line class="cx" y1="${T}" y2="${Ht - B}" stroke="var(--soft)" x1="${e.x}" x2="${e.x}" opacity="0"/><circle cx="${e.x}" cy="${e.y}" r="5" fill="var(--chart)" stroke="var(--face)" stroke-width="2"/>
  <text x="0" y="${Ht - 4}">${sd(t0)}</text><text x="${W - R}" y="${Ht - 4}" text-anchor="end">${sd(t1)}</text></svg></div>`;
}
function wireCharts(root) {
  $$(".chart", root).forEach(c => { const P = JSON.parse(c.dataset.p), show = (q, on) => { $("b", c).textContent = q.l; $("p span", c).textContent = q.d; const k = $("circle", c), x = $(".cx", c); k.setAttribute("cx", q.x); k.setAttribute("cy", q.y); x.setAttribute("x1", q.x); x.setAttribute("x2", q.x); x.setAttribute("opacity", on ? 1 : 0); };
    const mv = e => { const b = $("svg", c).getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 330; show(P.reduce((a, q) => Math.abs(q.x - x) < Math.abs(a.x - x) ? q : a), true); };
    c.onpointerdown = mv; c.onpointermove = mv; c.onpointerleave = c.onpointerup = () => show(P[P.length - 1], false); });
}
/* ---------- Instellingen ---------- */
const sw = (k, n, sub) => `<button class="row" role="switch" aria-checked="${!!S[k]}" data-a="flip:${k}"><div class="g">${n}${sub ? `<span>${sub}</span>` : ""}</div><i class="sw"></i></button>`;
const stpRow = (k, n, v) => `<div class="row"><div class="g">${n}</div><div class="stp"><button data-a="def:${k}:-1" aria-label="${n} less">−</button><b>${v}</b><button data-a="def:${k}:1" aria-label="${n} more">+</button></div></div>`;
function vSet() {
  const d = S.def;
  return `<div class="head"><h1>Settings</h1></div><h2 style="margin-top:0">Your plan</h2>${S.program.length ? `<div class="list">${byDay(S.program).map(x => dayRow(x, "day")).join("")}</div>` : '<p class="soft" style="margin:0 4px">You haven’t created any workouts yet.</p>'}
  <div class="btns"><button class="btn main" data-a="newday">Create workout</button><button class="btn" data-a="templates">Add a sample plan</button></div>
  <h2>During a workout</h2><div class="list">${sw("autoRest", "Start rest timer automatically")}${sw("sound", "Sound after rest", "Plays while the app is open")}${sw("awake", "Keep screen on")}${sw("tips", "Suggest weight and reps", "Based on your last session")}</div>
  <h2>Defaults for new exercises</h2><div class="list">${stpRow("sets", "Sets", d.sets)}${stpRow("lo", "Minimum reps", d.lo)}${stpRow("hi", "Maximum reps", d.hi)}${stpRow("rest", "Rest", clock(d.rest))}</div>
  <h2>General</h2><div class="list">${stpRow("weekGoal", "Workouts per week", S.weekGoal)}${stpRow("bar", "Bar weight", num(S.bar) + " kg")}<div class="row"><div class="g">Appearance</div><div class="seg tight">${[["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]].map(([k, n]) => `<button data-a="theme:${k}" aria-pressed="${S.theme === k}">${n}</button>`).join("")}</div></div></div>
  <h2>Data</h2><div class="list"><button class="row" data-a="export"><div class="g">Export backup<span>${S.backup ? "Last one on " + date(S.backup) : "Not done yet"}. Includes photos</span></div></button><label class="row"><div class="g">Restore backup<span>Replaces your workouts and measurements, adds photos</span></div><input type="file" accept=".json,application/json" id="imp"></label><button class="row" data-a="csv"><div class="g">Export all sets for Excel</div></button><button class="row" data-a="wipe"><div class="g" style="color:var(--bad)">Erase everything</div></button></div>
  <p class="soft small" style="margin:12px 4px 0">Everything is stored on this device only. Removing the app from your home screen deletes it, so save a backup to Files now and then.</p>`;
}
const redraw = () => { const y = scrollY; render(); scrollTo(0, y); };
act.flip = (k, b) => { S[k] = !S[k]; b.setAttribute("aria-checked", S[k]); save(); if (k === "sound" && S.sound) { unlockAudio(); setTimeout(beep, 80); } };
act.def = (k, d) => { d = +d; const x = S.def;
  if (k === "weekGoal") S.weekGoal = Math.max(1, Math.min(14, S.weekGoal + d)); else if (k === "bar") S.bar = Math.max(0, Math.min(30, S.bar + d * 2.5)); else bump(x, k, d);
  save(); redraw(); };
function bump(it, k, d) { if (k === "sets") it.sets = Math.max(1, Math.min(10, it.sets + d)); if (k === "lo") { it.lo = Math.max(1, it.lo + d); it.hi = Math.max(it.hi, it.lo); } if (k === "hi") { it.hi = Math.max(1, it.hi + d); it.lo = Math.min(it.lo, it.hi); } if (k === "rest") it.rest = Math.max(15, Math.min(600, it.rest + d * 15)); }
function setTheme() { const r = document.documentElement; if (S.theme === "auto") delete r.dataset.theme; else r.dataset.theme = S.theme; $$('meta[name="theme-color"]').forEach((m, i) => m.content = (S.theme === "auto" ? i : S.theme === "dark") ? "#000000" : "#E8EBEE"); }
act.theme = (k, b) => { S.theme = k; save(); setTheme(); press(b); };
act.templates = () => sheet("Sample plans", TEMPLATES.map((t, i) => `<h3>${t.name}</h3><div class="list"><div class="row"><div class="g">${t.info}<span>${t.days.map(d => d[0]).join(", ")}</span></div><button class="link" data-a="addtpl:${i}">Add</button></div></div>`).join("") + `<p class="soft small" style="margin:14px 4px 0">The plan is added to your workouts. You can then change every exercise, set and day.</p>`);
act.addtpl = i => { addTemplate(+i); closeSheet(); render(); toast("Plan added"); };
act.wipe = () => sheet("Erase everything?", `<p class="soft pad">Your plan, log, measurements and ${cnt(PH.length, "photo", "photos")} will be deleted from this device. This can’t be undone.</p><div class="btns"><button class="btn main" data-a="export">Export a backup first</button><button class="btn bad" data-a="wipenow">Erase everything</button><button class="btn" data-a="close">Cancel</button></div>`);
act.wipenow = async () => { try { await tx("readwrite", (m, d) => { m.clear(); d.clear(); }); } catch (e) {} PH = []; S = fresh(); save(); setTheme(); closeSheet(); tab = "train"; render(); toast("Everything erased"); };

/* Schema */
const dayOf = id => S.program.find(d => d.id === id);
act.newday = () => { const d = { id: "d" + uid(), name: "New workout", day: null, items: [] }; S.program.push(d); save(); act.day(d.id); };
act.day = id => {
  const d = dayOf(id);
  sheet("Edit workout", `<h3 style="margin-top:0">Name</h3><input class="in" value="${esc(d.name)}" maxlength="24" data-i="dname:${id}" aria-label="Workout name"><h3>Fixed day, if you have one</h3><div class="seg seven">${[1, 2, 3, 4, 5, 6, 0].map(x => `<button data-a="dday:${id}:${x}" aria-pressed="${d.day === x}" aria-label="${DAYS[x]}">${DAYS[x].slice(0, 2)}</button>`).join("")}</div>
  <h3>Exercises</h3>${d.items.length ? `<div class="list">${d.items.map((it, i) => `<div class="row"><button class="g" data-a="item:${id}:${i}">${esc(exOf(it.ex).name)}<span>${cnt(it.sets, "set", "sets")} of ${it.lo} to ${it.hi}, ${clock(it.rest)} rest</span></button>${i ? `<button class="ic" data-a="moveup:${id}:${i}" aria-label="Move up">${I.up}</button>` : ""}</div>`).join("")}</div>` : '<p class="soft" style="margin:0 4px">Still empty. Add your first exercise.</p>'}
  <div class="btns"><button class="btn${d.items.length ? "" : " main"}" data-a="dadd:${id}">Add exercise</button>${d.items.length ? '<button class="btn main" data-a="close">Done</button>' : ""}<button class="btn bad" data-a="delday:${id}">Delete workout</button></div>`, render);
};
act.dname = (v, id) => { dayOf(id).name = v.trim() || "Workout"; save(); };
act.dday = (id, x) => { const d = dayOf(id); x = +x; if (d.day === x) d.day = null; else { S.program.forEach(o => { if (o.day === x) o.day = null; }); d.day = x; } save(); act.day(id); };
act.moveup = (id, i) => { const l = dayOf(id).items, top = $("#sheet").scrollTop; i = +i; [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(); act.day(id); $("#sheet").scrollTop = top; };
act.dadd = id => picker("Add exercise", null, ex => { const d = dayOf(id); d.items.push({ ex, ...S.def }); save(); act.item(id, d.items.length - 1); });
act.delday = id => { const i = S.program.findIndex(d => d.id === id), [d] = S.program.splice(i, 1); save(); closeSheet(); render(); toast(`${d.name} deleted`, () => { S.program.splice(i, 0, d); save(); render(); }); };
act.item = (id, i) => {
  const it = dayOf(id).items[i], r = (k, n, v) => `<div class="row"><div class="g">${n}</div><div class="stp"><button data-a="adj:${id}:${i}:${k}:-1" aria-label="${n} less">−</button><b>${v}</b><button data-a="adj:${id}:${i}:${k}:1" aria-label="${n} more">+</button></div></div>`;
  sheet(exOf(it.ex).name, `<div class="list">${r("sets", "Sets", it.sets)}${r("lo", "Minimum reps", it.lo)}${r("hi", "Maximum reps", it.hi)}${r("rest", "Rest", clock(it.rest))}</div>${S.tips ? `<p class="soft small" style="margin:10px 4px 0">Once you hit ${it.hi} reps in every set, the app suggests ${num(stepOf(it.ex))} kg more next time.</p>` : ""}
  <div class="btns"><button class="btn main" data-a="day:${id}">Done</button><button class="btn" data-a="repl:${id}:${i}">Choose another exercise</button><button class="btn bad" data-a="delitem:${id}:${i}">Remove from this workout</button></div>`, render);
};
act.adj = (id, i, k, d) => { bump(dayOf(id).items[i], k, +d); save(); act.item(id, i); };
act.repl = (id, i) => picker("Choose an exercise", exOf(dayOf(id).items[i].ex).m, ex => { dayOf(id).items[i].ex = ex; save(); act.item(id, i); });
act.delitem = (id, i) => { dayOf(id).items.splice(i, 1); save(); act.day(id); };

/* Back-up */
document.addEventListener("change", async e => {
  if (e.target.id !== "imp" || !e.target.files[0]) return; let d; try { d = JSON.parse(await e.target.files[0].text()); } catch (x) {}
  if (!validBackup(d)) return toast("This isn’t a Stack backup");
  const old = S; S = upgrade(d.data); save(); setTheme(); let miss = 0;
  for (const p of d.photos || []) try { const { b64, ...m } = p; await putPhoto(m, Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer); } catch (x) { miss++; }
  render(); toast(`${cnt(S.history.length, "workout", "workouts")} restored${miss ? `, ${miss} photos failed` : ""}`, () => { S = old; save(); setTheme(); render(); });
});
async function give(name, text, type) {
  const f = new File([text], name, { type });
  if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia("(pointer: coarse)").matches) try { await navigator.share({ files: [f] }); return true; } catch (e) { if (e.name === "AbortError") return false; if (e.name === "NotAllowedError") return new Promise(ok => sheet("Backup is ready", '<div class="btns"><button class="btn main" id="sv">Save file</button></div>', () => ok(false)) || ($("#sv").onclick = async () => { try { await navigator.share({ files: [f] }); ok(true); } catch (x) { ok(false); } closeSheet(); })); }
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
}
const b64 = buf => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(",") + 1)); r.readAsDataURL(new Blob([buf])); });
act.export = async () => {
  const photos = []; if (PH.length) toast("Creating backup");
  try { for (const p of PH) photos.push({ ...p, b64: await b64(await photoBuf(p.id)) }); } catch (e) { return toast("Couldn’t read your photos. Try again."); }
  if (await give(`stack-backup-${dayKey(Date.now())}.json`, JSON.stringify({ app: "stack", saved: dayKey(Date.now()), data: { ...S, active: null }, photos }), "application/json")) { S.backup = Date.now(); save(); if ($("#sheet").open) closeSheet(); redraw(); toast("Backup saved"); }
};
act.csv = () => { const c = (1.5).toLocaleString().includes(","), q = v => `"${String(v).replace(/"/g, '""')}"`, r = [["Date", "Workout", "Exercise", "Set", "Kg", "Reps", "Warm-up"]]; S.history.forEach(h => h.items.forEach(i => i.sets.forEach((s, n) => r.push([dayKey(h.start), h.name, exOf(i.ex).name, n + 1, c ? String(s.w).replace(".", ",") : s.w, s.r, s.warm ? "yes" : ""])))); give("stack-sets.csv", "\ufeff" + r.map(x => x.map(q).join(c ? ";" : ",")).join("\r\n"), "text/csv"); };

/* ---------- Start ---------- */
load(); setTheme(); render();
loadPhotos().then(() => { if (PH.length && (tab === "prog" || tab === "log")) render(); }).catch(() => {});
if (S.active) openWorkout();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
