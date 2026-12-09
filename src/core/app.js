/* ---------- App registries and shared helpers ----------
   Each feature file adds to these three registries:
     V      — screens:  V.home = () => "<html>"   (the key is the view name used by go("home"))
     ACT    — actions:  Object.assign(ACT, { myAction(e, el) { ... } })   (wired to data-act="myAction")
     SHEETS — overlay sheets: SHEETS.how = () => "<html>"   (shown when S.sheet === "how") */
/* The app's name, in one place so it is easy to change. */
const APP_NAME = "Bit by Bit";

const V = {};
const ACT = {};
const SHEETS = {};

/* ---------- Helpers ---------- */
const $app = document.getElementById("app");
const $nav = document.getElementById("nav");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const lower1 = s => s.charAt(0).toLowerCase() + s.slice(1);
let toastTimer;
function toast(msg) {
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const t = document.createElement("div");
  t.className = "toast"; t.setAttribute("role", "status"); t.textContent = msg;
  document.getElementById("shell").appendChild(t);
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.remove(), 2400);
}
function go(view) { S.view = view; S.sheet = null; S.renaming = false; render(); const sc = $app.querySelector(".screen"); if (sc) sc.scrollTop = 0; }
const helpPill = `<button class="help-pill" data-act="support">${I.heart}Need help now?</button>`;
const topbar = (extra = "") => `<div class="topbar"><span class="brand"><svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 4C9 4 5 9 5 15c0 1.5.4 3 1 4l1.2-1.2C9 13 12.5 10 16 9c-3 1.8-6 5-7.6 9.6C9.4 19.5 10.7 20 12 20c6 0 8-7 7-16z"/></svg><span class="brand-name">${APP_NAME}</span></span><div class="right">${extra}${helpPill}</div></div>`;

/* Every finished step or care tile goes through here: it's logged for "Things you did today" and earns pixels.
   Each earned pixel remembers what it was for (S.earned), so a placed pixel can show its task later. */
function recordDone(text, title, task) {
  S.doneLog.push({ text, title });
  earnPixels(3, text, task);
}
/* task (optional) is the task id, so a placed pixel can later show how that task changed their mood. */
function earnPixels(n, text, task) {
  S.pixels += n;
  const at = Date.now();
  for (let k = 0; k < n; k++) S.earned.push(task ? { text, at, task } : { text, at });
}
