import { createDB } from "./transport.js";
import { FIREBASE_CONFIG } from "../config.js";
import * as snd from "./sound.js";

const app = document.getElementById("app");
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
const num = (s) => parseFloat(String(s).replace(/\s/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", "."));
const LETTERS = ["A", "B", "C", "D", "E", "F"];

let db = null, D = {}, quiz = null, code = null, role = null, lastKey = "", prevPhase = null, prevFx = null, myTeam = null;

// ---------- hulpfuncties ----------
const keyOf = (r, q) => `${r}_${q}`;
const curRound = () => quiz.rounds[D.state.r];
const curQ = () => curRound().questions[D.state.q];
const mult = (r) => quiz.rounds[r].multiplier || 1;
const teamIds = () => Object.keys(D.teams || {});
const tname = (id) => D.teams?.[id]?.name ?? id;

function totals(onlyRound = null, upTo = null) {
  const t = {}; teamIds().forEach((id) => (t[id] = 0));
  for (const [key, a] of Object.entries(D.awards || {})) {
    const r = +key.split("_")[0];
    if (onlyRound !== null && r !== onlyRound) continue;
    if (upTo !== null && r > upTo) continue;
    for (const [tid, p] of Object.entries(a || {})) if (t[tid] !== undefined) t[tid] += p;
  }
  return t;
}
const ranked = (t) => Object.entries(t).sort((a, b) => b[1] - a[1]);

async function computeAwards(r, q) {
  const Q = quiz.rounds[r].questions[q], key = keyOf(r, q), ans = D.answers?.[key] || {}, m = mult(r), upd = {};
  const st = D.state, total = (st.time || 20) * 1000;
  if (Q.type === "mc") {
    for (const [tid, a] of Object.entries(ans)) {
      if (+a.v === Q.answer) {
        const left = Math.max(0, Math.min(1, ((st.endsAt || 0) - (a.at || 0)) / total));
        upd[`awards/${key}/${tid}`] = Math.round((100 + 50 * left) * m);
      }
    }
  } else if (Q.type === "estimate") {
    const rows = Object.entries(ans).map(([tid, a]) => [tid, Math.abs(num(a.v) - Q.answer)]).filter((x) => !isNaN(x[1]));
    if (rows.length) {
      const best = Math.min(...rows.map((x) => x[1]));
      rows.filter((x) => x[1] === best).forEach(([tid]) => (upd[`awards/${key}/${tid}`] = (best === 0 ? 150 : 100) * m));
    }
  } else if (Q.type === "open") {
    const ok = [Q.answer, ...(Q.accept || [])].map(norm);
    for (const [tid, a] of Object.entries(ans)) if (ok.includes(norm(a.v))) upd[`awards/${key}/${tid}`] = 100 * m;
  }
  if (Object.keys(upd).length) await db.update(upd);
}

function startQ(r, q) {
  const Q = quiz.rounds[r].questions[q];
  const time = Q.type === "task" ? 0 : Q.time || (Q.type === "mc" ? 20 : 30);
  const now = db.now();
  return { phase: "question", r, q, time, startedAt: now, endsAt: time ? now + time * 1000 : null };
}

async function advance() {
  const s = D.state, R = quiz.rounds;
  let ns = null;
  if (s.phase === "lobby") ns = { phase: "round", r: 0, q: 0 };
  else if (s.phase === "round") ns = startQ(s.r, 0);
  else if (s.phase === "question") { await computeAwards(s.r, s.q); ns = { ...s, phase: "reveal", board: false }; }
  else if (s.phase === "reveal") ns = s.q + 1 < R[s.r].questions.length ? startQ(s.r, s.q + 1) : { phase: "roundscores", r: s.r, q: s.q };
  else if (s.phase === "roundscores") ns = s.r + 1 < R.length ? { phase: "round", r: s.r + 1, q: 0 } : { phase: "final", r: s.r, q: s.q };
  if (ns) await db.set("state", ns);
}
const fx = (type) => db.set("fx", { n: (D.fx?.n || 0) + 1, type });

// ---------- opstarten ----------
async function route() {
  const [, r, c] = location.hash.split("/");
  document.body.className = "";
  if (!r) return home();
  role = r; code = (c || "").toUpperCase();
  app.innerHTML = `<div class="center big">Verbinden…</div>`;
  db = await createDB(code, FIREBASE_CONFIG);
  const first = await db.get("meta");
  if (!first) { app.innerHTML = `<div class="center"><h1>Quiz ${esc(code)} niet gevonden</h1><p>Controleer de code of start een nieuwe quiz.</p><a class="btn" href="#/">Terug</a></div>`; return; }
  quiz = await (await fetch(`content/${first.quiz}.json`)).json();
  applyTheme(quiz.theme);
  document.body.classList.add("role-" + role);
  myTeam = localStorage.getItem("kq-team-" + code);
  lastKey = ""; prevPhase = null; prevFx = undefined;
  db.on("", (d) => { D = d || {}; render(); });
}
window.addEventListener("hashchange", () => location.reload());
route();

function applyTheme(t = {}) {
  const s = document.documentElement.style;
  s.setProperty("--bg1", t.bg1 || "#0b3d2e"); s.setProperty("--bg2", t.bg2 || "#06241b");
  s.setProperty("--accent", t.accent || "#f2c14e"); s.setProperty("--accent2", t.accent2 || "#d6453d");
}

async function home() {
  applyTheme();
  const list = await (await fetch("content/index.json")).json();
  app.innerHTML = `<div class="home"><h1>🎄 Kerstquiz</h1><p class="sub">Kies een quiz om te starten als quizmaster</p>
    <div class="cards">${list.map((q) => `<button class="card start" data-id="${esc(q.id)}"><b>${esc(q.title)}</b><span>${esc(q.subtitle || "")}</span></button>`).join("")}</div>
    <p class="sub">Meedoen met een code?</p>
    <form id="join"><input id="code" maxlength="4" placeholder="CODE" autocomplete="off"><button class="btn">Doe mee</button></form>
    <p class="sub small">${FIREBASE_CONFIG.apiKey ? "Online modus: telefoons kunnen meedoen" : "Lokale modus: geen Firebase ingesteld, telefoons kunnen niet meedoen"}</p></div>`;
  app.querySelectorAll(".start").forEach((b) => (b.onclick = () => createRoom(b.dataset.id)));
  $("#join").onsubmit = (e) => { e.preventDefault(); const c = $("#code").value.trim().toUpperCase(); if (c) location.hash = `#/play/${c}`; };
}
async function createRoom(id) {
  const q = await (await fetch(`content/${id}.json`)).json();
  const c = Array.from({ length: 4 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ"[Math.floor(Math.random() * 24)]).join("");
  const tmp = await createDB(c, FIREBASE_CONFIG);
  const teams = {};
  q.duos.forEach((d, i) => (teams["t" + (i + 1)] = { name: d.name, members: d.members || "" }));
  await tmp.set("", { meta: { quiz: id, code: c, created: Date.now() }, state: { phase: "lobby" }, teams });
  location.hash = `#/host/${c}`;
}

// ---------- render ----------
function render() {
  if (!D.state) return;
  if (role === "screen") renderScreen();
  else if (role === "host") renderHost();
  else if (role === "play") renderPlayer();
}

function phaseFx() {
  const p = D.state.phase;
  if (role === "screen") {
    if (prevFx === undefined) prevFx = D.fx?.n || 0;
    else if ((D.fx?.n || 0) !== prevFx) { prevFx = D.fx?.n || 0; snd.play(D.fx.type); }
    if (prevPhase !== null && p !== prevPhase) {
      if (p === "round") snd.play("bells");
      if (p === "reveal") snd.play("ding");
      if (p === "final") snd.play("fanfare");
      if (p === "question") snd.play("gong");
    }
  }
  prevPhase = p;
}

// ---- tv-scherm ----
function screenKey() {
  const s = D.state, base = [s.phase, s.r, s.q, s.board ? 1 : 0].join("|");
  if (s.phase === "lobby") return base + JSON.stringify(Object.fromEntries(teamIds().map((i) => [i, !!D.teams[i].claimed])));
  if (["reveal", "roundscores", "final"].includes(s.phase) || s.board) return base + JSON.stringify(D.awards || {});
  return base;
}

function snow() {
  return `<div class="snow">${Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-duration:${8 + (i % 7) * 2}s;animation-delay:-${(i * 1.3) % 12}s;font-size:${10 + (i % 5) * 6}px">❄</i>`).join("")}</div>`;
}

function scoreboard(t, gain = null, limit = 99) {
  const rows = ranked(t).slice(0, limit), max = Math.max(1, ...rows.map((r) => r[1]));
  return `<div class="board">${rows.map(([id, p], i) => `<div class="brow" style="--w:${(p / max) * 100}%"><span class="pos">${i + 1}</span><span class="nm">${esc(tname(id))}<small>${esc(D.teams[id].members || "")}</small></span><span class="bar"><i></i></span><span class="pt">${p}${gain && gain[id] ? `<small>+${gain[id]}</small>` : ""}</span></div>`).join("")}</div>`;
}

function mediaHTML(Q, running) {
  const m = Q.media;
  if (!m) return "";
  if (m.type === "image") return `<div class="media ${m.zoom ? "zoom" : ""} ${running && m.zoom ? "run" : ""}" style="--zt:${D.state.time || 30}s"><img src="${esc(m.src)}" alt=""></div>`;
  if (m.type === "audio") return `<div class="media audio"><audio src="${esc(m.src)}" ${running ? "autoplay" : ""} controls></audio></div>`;
  if (m.type === "emoji") return `<div class="media emoji">${esc(m.text)}</div>`;
  return "";
}

function renderScreen() {
  phaseFx();
  const key = screenKey();
  if (key === lastKey) return updateDynamic();
  lastKey = key;
  const s = D.state, st = (h, cls = "") => (app.innerHTML = `${snow()}<div class="screen ${cls}">${h}</div>${soundGate()}`);
  if (s.board) return st(`<h2 class="title">Tussenstand</h2>${scoreboard(totals())}`);
  if (s.phase === "lobby") {
    const url = location.origin + location.pathname.replace(/[^/]*$/, "") + `#/play/${code}`;
    st(`<div class="lobby"><div><h1 class="hero">${esc(quiz.title)}</h1><p class="sub">${esc(quiz.subtitle || "")}</p>
      <div class="chips">${teamIds().map((i) => `<span class="chip ${D.teams[i].claimed ? "on" : ""}">${esc(D.teams[i].name)}</span>`).join("")}</div></div>
      <div class="joinbox"><div id="qr"></div><div class="jc">${esc(code)}</div><div class="ju">${esc(url.replace(/^https?:\/\//, ""))}</div></div></div>`);
    drawQR(url);
  } else if (s.phase === "round") {
    const R = curRound();
    st(`<div class="roundcard"><div class="kicker">Ronde ${s.r + 1} van ${quiz.rounds.length}</div><h1 class="hero">${esc(R.title)}</h1><p class="sub">${esc(R.intro || "")}</p>${mult(s.r) > 1 ? `<div class="badge">× ${mult(s.r)} punten!</div>` : ""}</div>`);
  } else if (s.phase === "question" || s.phase === "reveal") {
    const Q = curQ(), rev = s.phase === "reveal", R = curRound();
    const head = `<div class="qhead"><span>Ronde ${s.r + 1}: ${esc(R.title)}</span><span>Vraag ${s.q + 1}/${R.questions.length}</span></div>`;
    let body = `<h2 class="q">${esc(Q.q)}</h2>${mediaHTML(Q, !rev)}`;
    if (Q.type === "mc") body += `<div class="opts">${Q.options.map((o, i) => `<div class="opt o${i} ${rev ? (i === Q.answer ? "right" : "dim") : ""}"><b>${LETTERS[i]}</b>${esc(o)}</div>`).join("")}</div>`;
    else if (!rev) body += `<p class="hint">${Q.type === "task" ? "Kijk naar de quizmaster!" : Q.type === "estimate" ? "Typ een getal op je telefoon. Het dichtst bij wint." : "Typ je antwoord op je telefoon."}</p>`;
    if (rev) {
      const aw = D.awards?.[keyOf(s.r, s.q)] || {}, win = Object.entries(aw).filter((x) => x[1] > 0);
      if (Q.type !== "mc") body += `<div class="answer">Antwoord: <b>${esc(Q.type === "estimate" ? `${Q.answer.toLocaleString("nl-NL")} ${Q.unit || ""}` : Q.answer)}</b></div>`;
      if (Q.fact) body += `<p class="fact">${esc(Q.fact)}</p>`;
      body += `<div class="winners">${win.length ? win.map(([id, p]) => `<span class="chip on">${esc(tname(id))} <b>+${p}</b></span>`).join("") : '<span class="sub">Niemand had het goed</span>'}</div>`;
    } else body += `<div class="timer" data-ends="${s.endsAt || 0}" data-total="${s.time || 0}"><i></i><span class="tn"></span></div><div class="ans" id="ansCount"></div>`;
    st(head + body);
  } else if (s.phase === "roundscores") {
    st(`<h2 class="title">Stand na ronde ${s.r + 1}</h2>${scoreboard(totals(), totals(s.r))}`);
  } else if (s.phase === "final") {
    const rk = ranked(totals());
    st(`<h1 class="hero">🏆 Eindstand</h1><div class="podium">${[1, 0, 2].map((i) => rk[i] ? `<div class="pod p${i + 1}"><div class="who">${esc(tname(rk[i][0]))}<small>${esc(D.teams[rk[i][0]].members || "")}</small></div><div class="blk"><b>${i + 1}</b><span>${rk[i][1]}</span></div></div>` : "").join("")}</div>${rk.length > 3 ? scoreboard(Object.fromEntries(rk.slice(3)), null, 9) : ""}`);
  }
  updateDynamic();
}

function soundGate() {
  return (snd.gate.unlocked ? "" : `<div class="gate" id="gate">🔊 Klik hier om geluid aan te zetten</div>`);
}
document.addEventListener("click", (e) => { if (e.target.closest("#gate")) { snd.unlock(); snd.gate.unlocked = true; $("#gate")?.remove(); snd.play("ding"); } });

function drawQR(url) {
  const el = $("#qr"); if (!el) return;
  const s = document.createElement("script");
  s.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js";
  s.onload = () => { const q = qrcode(0, "M"); q.addData(url); q.make(); el.innerHTML = q.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); };
  document.head.appendChild(s);
}

function updateDynamic() {
  const s = D.state;
  const c = $("#ansCount");
  if (c && s.phase === "question") {
    const n = Object.keys(D.answers?.[keyOf(s.r, s.q)] || {}).length;
    c.textContent = `${n} van ${teamIds().length} duo's hebben geantwoord`;
  }
}
setInterval(() => {
  document.querySelectorAll(".timer").forEach((t) => {
    const ends = +t.dataset.ends, total = +t.dataset.total * 1000;
    if (!ends || !db) { t.style.display = "none"; return; }
    const left = Math.max(0, ends - db.now());
    t.querySelector("i").style.width = (total ? (left / total) * 100 : 0) + "%";
    t.classList.toggle("low", left < 6000);
    const tn = t.querySelector(".tn"); if (tn) tn.textContent = Math.ceil(left / 1000);
  });
  document.querySelectorAll("[data-lock-ends]").forEach((el) => {
    const ends = +el.dataset.lockEnds;
    if (ends && db && db.now() > ends) lockPlayer();
  });
}, 200);

// ---- host ----
function nextLabel() {
  const p = D.state.phase;
  return { lobby: "Start quiz ▶", round: "Eerste vraag ▶", question: "Toon antwoord ▶", reveal: "Volgende ▶", roundscores: "Volgende ronde ▶", final: "Einde" }[p] || "Volgende ▶";
}
function renderHost() {
  const s = D.state, tot = totals();
  const hasQ = ["question", "reveal"].includes(s.phase), Q = hasQ ? curQ() : null, key = hasQ ? keyOf(s.r, s.q) : "", ans = D.answers?.[key] || {}, aw = D.awards?.[key] || {};
  const url = location.origin + location.pathname.replace(/[^/]*$/, "");
  const roundOpts = quiz.rounds.map((r, i) => `<option value="${i}" ${s.r === i && s.phase === "round" ? "selected" : ""}>Ronde ${i + 1}: ${esc(r.title)}</option>`).join("");
  const ansTxt = Q ? (Q.type === "mc" ? `${LETTERS[Q.answer]}: ${Q.options[Q.answer]}` : Q.type === "task" ? "(opdracht, geef zelf punten)" : `${Q.answer}${Q.unit ? " " + Q.unit : ""}`) : "";
  app.innerHTML = `<div class="host">
    <header><div><b>Quizmaster</b> · code <span class="code">${esc(code)}</span> · ${esc(quiz.title)} · <span class="tag">${db.mode === "firebase" ? "online" : "lokaal (geen telefoons)"}</span></div>
    <div><button class="btn sm" id="openTv">📺 Open tv-scherm</button> <button class="btn sm ghost" id="copyTv">Kopieer tv-link</button></div></header>
    <section class="now"><div class="ph">${esc(s.phase)}${hasQ ? ` · ronde ${s.r + 1} vraag ${s.q + 1}/${curRound().questions.length}` : ""}</div>
      ${hasQ ? `<h3>${esc(Q.q)}</h3><div class="ansline">Antwoord: <b>${esc(ansTxt)}</b></div>${Q.fact ? `<div class="factline">ℹ️ ${esc(Q.fact)}</div>` : ""}${Q.host ? `<div class="factline">🎤 ${esc(Q.host)}</div>` : ""}` : `<h3>${s.phase === "round" ? esc(curRound().title) : s.phase === "lobby" ? "Wachten op duo's…" : ""}</h3>`}
      ${s.phase === "question" && s.endsAt ? `<div class="timer" data-ends="${s.endsAt}" data-total="${s.time * 1000 / 1000}"><i></i><span class="tn"></span></div>` : ""}
    </section>
    <div class="ctl"><button class="btn big" id="next">${nextLabel()}</button>
      ${s.phase === "question" ? `<button class="btn" id="lock">Sluit antwoorden</button><button class="btn ghost" id="plus">+10 sec</button>` : ""}
      <button class="btn ghost" id="board">${s.board ? "Verberg scorebord" : "Toon scorebord"}</button>
      <select id="jump"><option value="">Spring naar…</option>${roundOpts}</select></div>
    <div class="fxs">${[["gong", "🔔 Gong"], ["drumroll", "🥁 Drumroll"], ["ding", "✔️ Goed"], ["wrong", "❌ Fout"], ["fanfare", "🎉 Fanfare"], ["bells", "🎄 Bellen"]].map(([k, l]) => `<button class="btn fx" data-fx="${k}">${l}</button>`).join("")}</div>
    <table class="teams"><thead><tr><th>Duo</th><th>Antwoord</th><th>Punten</th><th>Corrigeer</th><th>Totaal</th></tr></thead><tbody>
    ${teamIds().map((id) => `<tr class="${D.teams[id].claimed ? "" : "off"}"><td><b>${esc(D.teams[id].name)}</b><small>${esc(D.teams[id].members || "")}${D.teams[id].claimed ? "" : " · niet verbonden"}</small></td>
      <td class="av">${ans[id] ? esc(Q?.type === "mc" ? `${LETTERS[+ans[id].v]}: ${Q.options[+ans[id].v] ?? ""}` : ans[id].v) : "–"}</td>
      <td>${aw[id] ?? 0}</td>
      <td>${hasQ ? `<button class="mini" data-a="${id}" data-p="full">✓</button><button class="mini" data-a="${id}" data-p="0">✗</button><button class="mini" data-a="${id}" data-p="-25">−25</button><button class="mini" data-a="${id}" data-p="25">+25</button>` : ""}</td>
      <td><b>${tot[id]}</b></td></tr>`).join("")}</tbody></table>
    <div class="foot"><button class="btn ghost sm" id="reset">Quiz resetten</button></div></div>`;
  $("#next").onclick = advance;
  $("#lock")?.addEventListener("click", () => db.set("state/endsAt", db.now()));
  $("#plus")?.addEventListener("click", () => db.set("state/endsAt", Math.max(db.now(), s.endsAt) + 10000));
  $("#board").onclick = () => db.set("state/board", !s.board);
  $("#jump").onchange = (e) => { if (e.target.value !== "") db.set("state", { phase: "round", r: +e.target.value, q: 0 }); };
  $("#openTv").onclick = () => window.open(`${url}#/screen/${code}`, "kqscreen");
  $("#copyTv").onclick = () => navigator.clipboard?.writeText(`${url}#/screen/${code}`);
  app.querySelectorAll(".fx").forEach((b) => (b.onclick = () => fx(b.dataset.fx)));
  app.querySelectorAll(".mini").forEach((b) => (b.onclick = () => {
    const id = b.dataset.a, cur = aw[id] || 0, m = mult(s.r);
    const v = b.dataset.p === "full" ? 100 * m : b.dataset.p === "0" ? 0 : Math.max(0, cur + +b.dataset.p);
    db.set(`awards/${key}/${id}`, v);
  }));
  $("#reset").onclick = () => { if (confirm("Alle antwoorden en punten wissen en terug naar de lobby?")) db.update({ state: { phase: "lobby" }, answers: null, awards: null }); };
}

// ---- telefoon ----
function lockPlayer() {
  document.querySelectorAll(".pl-input").forEach((e) => (e.disabled = true));
  const st = $("#pstat"); if (st && !st.dataset.done) st.textContent = "Tijd is om!";
}
function renderPlayer() {
  const s = D.state;
  if (!myTeam || !D.teams?.[myTeam]) {
    const k = "pick" + JSON.stringify(Object.fromEntries(teamIds().map((i) => [i, !!D.teams[i].claimed])));
    if (k === lastKey) return; lastKey = k;
    app.innerHTML = `<div class="pl"><h1>${esc(quiz.title)}</h1><p>Wie zijn jullie? Kies jullie duo:</p>${teamIds().map((i) => `<button class="card pick" data-id="${i}"><b>${esc(D.teams[i].name)}</b><span>${esc(D.teams[i].members || "")}</span></button>`).join("")}</div>`;
    app.querySelectorAll(".pick").forEach((b) => (b.onclick = () => { myTeam = b.dataset.id; localStorage.setItem("kq-team-" + code, myTeam); db.set(`teams/${myTeam}/claimed`, true); lastKey = ""; render(); }));
    return;
  }
  const key = [s.phase, s.r, s.q, s.board ? 1 : 0].join("|") + (s.phase === "reveal" || s.phase === "roundscores" || s.phase === "final" ? JSON.stringify(D.awards || {}) : "");
  const head = `<div class="pl-head"><b>${esc(tname(myTeam))}</b><span>${totals()[myTeam] ?? 0} punten</span></div>`;
  if (key === lastKey) return updatePlayerDynamic();
  lastKey = key;
  const st = (h) => (app.innerHTML = `<div class="pl">${head}${h}</div>`);
  if (s.phase === "lobby") return st(`<div class="pl-msg">Je zit erin! 🎄<br>De quiz begint zo.</div>`);
  if (s.phase === "round") return st(`<div class="pl-msg">Ronde ${s.r + 1}<br><b>${esc(curRound().title)}</b></div>`);
  if (s.phase === "roundscores") { const rk = ranked(totals()), pos = rk.findIndex((x) => x[0] === myTeam) + 1; return st(`<div class="pl-msg">Jullie staan op plek <b>${pos}</b></div>`); }
  if (s.phase === "final") { const rk = ranked(totals()), pos = rk.findIndex((x) => x[0] === myTeam) + 1; return st(`<div class="pl-msg">Eindstand: plek <b>${pos}</b> 🏆</div>`); }
  const Q = curQ(), k = keyOf(s.r, s.q), mine = D.answers?.[k]?.[myTeam];
  if (s.phase === "reveal") {
    const p = D.awards?.[k]?.[myTeam] || 0;
    return st(`<div class="pl-msg ${p > 0 ? "good" : "bad"}">${p > 0 ? `Goed! +${p}` : "Helaas, geen punten"}<small>${Q.type === "mc" ? `Antwoord: ${LETTERS[Q.answer]}. ${esc(Q.options[Q.answer])}` : esc(Q.answer)}</small></div>`);
  }
  // question
  let input = "";
  if (Q.type === "mc") input = `<div class="popts">${Q.options.map((o, i) => `<button class="pl-input popt o${i} ${mine && +mine.v === i ? "sel" : ""}" data-i="${i}"><b>${LETTERS[i]}</b>${esc(o)}</button>`).join("")}</div>`;
  else if (Q.type === "task") input = `<div class="pl-msg">Kijk naar de quizmaster!</div>`;
  else input = `<form id="pf"><input class="pl-input" id="pv" ${Q.type === "estimate" ? 'inputmode="decimal"' : ""} placeholder="Jullie antwoord" value="${esc(mine?.v ?? "")}" autocomplete="off"><button class="btn big pl-input">Verstuur</button></form>`;
  st(`<h2 class="pq">${esc(Q.q)}</h2>${input}<div id="pstat" ${mine ? 'data-done="1"' : ""}>${mine ? "Verstuurd ✓ (je mag nog wijzigen)" : ""}</div>${s.endsAt ? `<div class="timer" data-ends="${s.endsAt}" data-total="${s.time}" data-lock-ends="${s.endsAt}"><i></i><span class="tn"></span></div>` : ""}`);
  const send = async (v) => {
    if (s.endsAt && db.now() > s.endsAt + 400) return lockPlayer();
    await db.set(`answers/${k}/${myTeam}`, { v, at: db.now() });
    const ps = $("#pstat"); if (ps) { ps.dataset.done = 1; ps.textContent = "Verstuurd ✓ (je mag nog wijzigen)"; }
  };
  app.querySelectorAll(".popt").forEach((b) => (b.onclick = () => { app.querySelectorAll(".popt").forEach((x) => x.classList.remove("sel")); b.classList.add("sel"); send(+b.dataset.i); }));
  const pf = $("#pf"); if (pf) pf.onsubmit = (e) => { e.preventDefault(); const v = $("#pv").value.trim(); if (v) send(v); };
}
function updatePlayerDynamic() {
  const h = $(".pl-head span"); if (h) h.textContent = `${totals()[myTeam] ?? 0} punten`;
}
