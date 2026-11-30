// Transport-laag: Firebase Realtime Database als config.js is ingevuld, anders localStorage
// (localStorage = alleen dezelfde browser, genoeg voor tv-venster + host-venster zonder telefoons).

const FB = "10.12.2";
const split = (p) => (p || "").split("/").filter(Boolean);
const clone = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v === undefined ? null : v)));
const getPath = (o, parts) => parts.reduce((a, k) => (a == null ? undefined : a[k]), o);

function setPath(root, parts, val) {
  if (!parts.length) return val === null || val === undefined ? {} : val;
  let o = root;
  for (let i = 0; i < parts.length - 1; i++) {
    if (typeof o[parts[i]] !== "object" || o[parts[i]] === null) o[parts[i]] = {};
    o = o[parts[i]];
  }
  const last = parts[parts.length - 1];
  if (val === null || val === undefined) delete o[last];
  else o[last] = val;
  return root;
}

function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = src; s.onload = res; s.onerror = () => rej(new Error("load " + src));
    document.head.appendChild(s);
  });
}

function localDB(room) {
  const key = "kq:" + room;
  const listeners = [];
  const read = () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } };
  const write = (d) => localStorage.setItem(key, JSON.stringify(d));
  const notify = () => { const d = read(); listeners.forEach((l) => l.cb(clone(getPath(d, l.parts)))); };
  window.addEventListener("storage", (e) => { if (e.key === key) notify(); });
  return {
    mode: "local",
    now: () => Date.now(),
    async set(path, val) { let d = read(); d = setPath(d, split(path), val); write(d); notify(); },
    async update(obj) { let d = read(); for (const [p, v] of Object.entries(obj)) d = setPath(d, split(p), v); write(d); notify(); },
    async get(path) { return clone(getPath(read(), split(path))); },
    on(path, cb) {
      const l = { parts: split(path), cb };
      listeners.push(l);
      cb(clone(getPath(read(), l.parts)));
      return () => listeners.splice(listeners.indexOf(l), 1);
    },
  };
}

async function firebaseDB(room, cfg) {
  await loadScript(`https://www.gstatic.com/firebasejs/${FB}/firebase-app-compat.js`);
  await loadScript(`https://www.gstatic.com/firebasejs/${FB}/firebase-database-compat.js`);
  if (!firebase.apps.length) firebase.initializeApp(cfg);
  const dbr = firebase.database();
  let offset = 0;
  dbr.ref(".info/serverTimeOffset").on("value", (s) => { offset = s.val() || 0; });
  const ref = (p) => dbr.ref(("kq/" + room + "/" + (p || "")).replace(/\/$/, ""));
  return {
    mode: "firebase",
    now: () => Date.now() + offset,
    set: (p, v) => ref(p).set(v === undefined ? null : v),
    update: (obj) => ref("").update(obj),
    get: async (p) => (await ref(p).get()).val(),
    on(p, cb) { const r = ref(p); const h = r.on("value", (s) => cb(s.val())); return () => r.off("value", h); },
  };
}

export async function createDB(room, cfg) {
  if (cfg && cfg.apiKey && cfg.databaseURL) {
    try { return await firebaseDB(room, cfg); } catch (e) { console.warn("Firebase niet bereikbaar, lokale modus", e); }
  }
  return localDB(room);
}
