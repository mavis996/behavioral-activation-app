/* ---------- Saving on this device ----------
   Tasks, artwork, settings and today's log are kept in this browser's localStorage,
   so they survive a reload. Nothing is sent anywhere.
   "Things you did today" and the care tiles start fresh on a new day.
   If storage is blocked (some private windows), the app still works and forgets on reload.
   Loaded right after core/state.js; render() calls saveState() after every redraw. */
const SAVE_KEY = "small-steps-v1";
const KEEP = ["tasks", "doneLog", "moods", "finished", "pixels", "earned", "settings", "careDone", "photoN", "giftDay", "tips", "plan", "suggest"];
let saving = true;

const dayKey = () => new Date().toDateString();
const packArt = a => ({ ...a, placed: [...a.placed] });
const unpackArt = a => ({ ...a, placed: new Set(a.placed) });

function saveState() {
  if (!saving) return;
  const data = { day: dayKey(), art: packArt(S.art), collection: S.collection.map(packArt) };
  KEEP.forEach(k => data[k] = S[k]);
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch { /* storage full or blocked */ }
}

function loadState() {
  let data = null;
  try { data = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { /* blocked or unreadable */ }
  if (!data) return;
  const defaults = S.settings;
  KEEP.forEach(k => { if (k in data) S[k] = data[k]; });
  S.settings = { ...defaults, ...data.settings }; // keep defaults for settings added later
  // Saved before the care tip existed: skip it if they've already seen the pills.
  S.tips = { start: false, care: !!(data.finished && data.finished.length), ...S.tips };
  S.suggest = { offDay: null, skipDay: null, skip: 0, ...S.suggest };
  S.plan = { ...S.plan };
  if (data.art) S.art = upgradeArt(unpackArt(data.art));
  if (data.collection) S.collection = data.collection.map(a => upgradeArt(unpackArt(a)));
  if (data.day !== dayKey()) { S.doneLog = []; S.careDone = {}; }
  // Drop leftovers from a reload mid-request, and keep new ids clear of saved ones.
  S.tasks.forEach(t => t.steps.forEach(s => { delete s.pending; delete s.fresh; }));
  const ids = S.tasks.flatMap(t => [t.id, ...t.steps.map(s => s.id), ...t.history.flat().map(s => s.id)]);
  uid = Math.max(uid, ...ids) + 1;
}

/* Settings → "Start over": wipe what's saved and reload with the starting data. */
function clearSaved() {
  saving = false;
  try { localStorage.removeItem(SAVE_KEY); } catch { /* nothing to clear */ }
  location.reload();
}

loadState();
window.addEventListener("pagehide", saveState);
