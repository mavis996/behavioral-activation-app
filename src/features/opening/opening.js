/* ---------- Opening ----------
   The first screen: a calm scene, a kind message and a few pixels for opening the app. */

/* Calm opening scenes */
const SCENES = [
  `<svg viewBox="0 0 200 160"><circle cx="138" cy="52" r="26" style="fill:var(--sand)"/><circle cx="138" cy="52" r="17" style="fill:var(--clay);opacity:.55"/><path d="M0 120 Q50 80 100 110 T200 100 V160 H0z" style="fill:var(--leaf-soft)"/><path d="M0 138 Q60 112 120 132 T200 128 V160 H0z" style="fill:var(--leaf);opacity:.55"/></svg>`,
  `<svg viewBox="0 0 200 160"><ellipse cx="100" cy="140" rx="62" ry="8" style="fill:var(--leaf-soft)"/><path d="M100 136 C100 100 98 80 100 52" style="stroke:var(--leaf);stroke-width:4;fill:none;stroke-linecap:round"/><path d="M100 92 C76 92 64 76 62 58 C84 58 98 70 100 92z" style="fill:var(--leaf)"/><path d="M100 76 C122 76 136 62 138 42 C116 42 102 54 100 76z" style="fill:var(--leaf);opacity:.7"/><circle cx="100" cy="46" r="7" style="fill:var(--clay)"/></svg>`,
  `<svg viewBox="0 0 200 160"><path d="M90 40 q-8 -12 0 -24 M110 40 q-8 -12 0 -24" style="stroke:var(--leaf);stroke-width:3;fill:none;stroke-linecap:round;opacity:.6"/><path d="M58 58 H142 V100 a30 30 0 0 1 -30 30 H88 a30 30 0 0 1 -30 -30z" style="fill:var(--clay);opacity:.8"/><path d="M142 70 h8 a14 14 0 0 1 0 28 h-10" style="stroke:var(--clay);stroke-width:7;fill:none;opacity:.8"/><ellipse cx="100" cy="138" rx="66" ry="7" style="fill:var(--leaf-soft)"/></svg>`,
];
/* Kind messages, one per visit, rotating so it doesn't feel repetitive. */
const OPENINGS = [
  "You opened the app. That's a real step.",
  "Here's a little something for today: you don't have to do it all.",
  "Small is still something.",
  "Rest counts too.",
  "Whatever today looks like, you're welcome here.",
  "One tiny thing is plenty.",
];
/* Opening the app earns 3–5 pixels, once a day. S.openGift is what this visit earned (0 if already claimed today). */
function giveOpenGift(force) {
  if (!force && S.giftDay === dayKey()) { S.openGift = 0; return; }
  S.openGift = 3 + Math.floor(Math.random() * 3);
  S.giftDay = dayKey();
  earnPixels(S.openGift, "Opened the app");
}

V.opening = () => {
  const n = S.openGift;
  const gift = n
    ? `<div class="px-count"><span class="dot"></span><span>Here are <b>${n}</b> pixels for your artwork.</span></div>`
    : `<p class="muted">Today's opening pixels are already in your artwork.</p>`;
  return `<div class="opening fade-in">
    <div><p class="welcome">${S.opens > 0 ? "Welcome back." : `Welcome to ${APP_NAME}.`}</p></div>
    <div class="art" aria-hidden="true">${SCENES[S.openIdx % SCENES.length]}</div>
    <div class="stack" style="gap:16px">
      <p class="msg">${esc(OPENINGS[S.openIdx % OPENINGS.length])}</p>
      ${gift}
    </div>
    <div class="stack">
      ${n ? `<button class="btn btn-earth" data-go="gallery">Add to my artwork</button>` : ""}
      <button class="btn ${n ? "btn-soft" : "btn-primary"}" data-go="home">Go to Home</button>
    </div>
  </div>`;
};
