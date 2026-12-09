/* ---------- Basic care ----------
   "Taking care of you" tiles on Home (water, food, a bathroom break...).
   Which tiles show is chosen in Settings. */
const careIcon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const BASICS = [
  { k: "water", tile: "Some water", did: "Had some water", icon: careIcon('<path d="M6 4h12l-1.5 15a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1z"/><path d="M6.6 10h10.8"/>') },
  { k: "food", tile: "A little food", did: "Ate a little something", icon: careIcon('<path d="M3 11h18a9 9 0 0 1-18 0z"/><path d="M9 7c0-2 1.5-2 1.5-4M14 7c0-2 1.5-2 1.5-4"/>') },
  { k: "break", tile: "Bathroom break", did: "Took a short break", private: true, icon: careIcon('<rect x="6" y="3" width="12" height="18" rx="1.5"/><circle cx="14.5" cy="12" r=".8" fill="currentColor"/>') },
  { k: "face", tile: "Wash your face", did: "Washed your face", icon: careIcon('<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>') },
  { k: "teeth", tile: "Brush your teeth", did: "Brushed your teeth", icon: careIcon('<path d="M4 20 15 9"/><rect x="13" y="3" width="8" height="5" rx="1.5" transform="rotate(45 17 5.5)"/>') },
  { k: "clothes", tile: "Change clothes", did: "Changed your clothes", icon: careIcon('<path d="M8 4 4 7l2 3 2-1v11h8V9l2 1 2-3-4-3c0 2-1.8 3-4 3S8 6 8 4z"/>') },
  { k: "air", tile: "Fresh air", did: "Got some fresh air", icon: careIcon('<path d="M3 9h11a3 3 0 1 0-3-3M3 15h14a3 3 0 1 1-3 3M3 12h7"/>') },
];

/* Shown once, the first time the pills appear (right after the first finished task). */
const careTip = `<div class="tip" role="note">
    <p><b>New:</b> tiny things count too. Tap one when you've done it.</p>
    <button class="link" data-act="careTipDone">Got it</button>
  </div>`;

/* Rendered near the top of Home, above the task cards, as small pills so it's always in view. */
function careSection() {
  const items = BASICS.filter(b => S.settings.basics.includes(b.k));
  if (!items.length) return "";
  return `<section class="care-row" aria-label="Taking care of you">
    <p class="care-head"><span class="label">Taking care of you</span><span class="small muted">Tap one if you did it</span></p>
    <div class="tip-anchor">${S.tips.care || S.sheet ? "" : careTip /* wait until any sheet (like the Gallery intro) is closed */}<div class="care">${items.map(b => {
      const did = S.careDone[b.k];
      return `<button class="care-pill ${did ? "did" : ""}" data-act="care" data-k="${b.k}" aria-label="${b.tile}${did ? ", done today" : ""}">${did ? I.check : b.icon}<span>${b.tile}</span></button>`;
    }).join("")}</div></div>
  </section>`;
}

/* Tapping a tile asks first, so a stray tap doesn't count something they haven't done. */
SHEETS.careAsk = () => {
  const b = BASICS.find(x => x.k === S.careAsk);
  return `<div class="sheet-bg" data-act="closeSheet"><div class="sheet care-ask" role="dialog" aria-label="${esc(b.tile)}">
    <span class="care-ask-icon">${b.icon}</span>
    <h2>${esc(b.tile)}</h2>
    <p class="muted">Tap below once you've done it. Any amount counts.</p>
    <button class="btn btn-primary" data-act="careYes">${I.check.replace("<svg", '<svg width="22" height="22"')}I did this</button>
    <button class="link" data-act="closeSheet">Not yet</button>
  </div></div>`;
};

Object.assign(ACT, {
  care(e, el) { S.tips.care = true; S.careAsk = el.dataset.k; S.sheet = "careAsk"; render(); },
  careYes() {
    const b = BASICS.find(x => x.k === S.careAsk);
    S.sheet = null;
    S.careDone[b.k] = (S.careDone[b.k] || 0) + 1;
    recordDone(b.did, b.tile);
    S.last = { text: b.did, kind: "care" };
    S.afterStage = "art"; S.mood = null; go("after"); // no mood question for a care tile
  },
});
