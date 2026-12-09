/* ---------- Sample notifications ----------
   Lock-screen preview of reminder wording in each tone (opened from Settings). */
const TONES = {
  "Gentle": ["Want to grab something small to eat? Even one bite counts.", "Feel like standing up for a minute? No pressure.", "Your artwork has room for one more pixel, whenever you're ready."],
  "Just the facts": ["Something small to eat, if you want.", "A minute of standing, if you feel like it.", "Your artwork has space for a pixel."],
  "A bit cheerful": ["A little snack might feel nice. Even one bite counts.", "How about a tiny stretch? Only if you like.", "Your garden has a cozy spot waiting for a new pixel."],
};
V.notifs = () => `<div class="screen">
  <button class="back" data-go="settings">${I.back}Back</button>
  <h1>Sample notifications</h1>
  <div class="seg">${Object.keys(TONES).map(t => `<button aria-pressed="${S.settings.tone === t}" data-act="tone" data-t="${t}">${t}</button>`).join("")}</div>
  <div class="lock">
    <div class="time">10:24</div>
    ${TONES[S.settings.tone].map((m, i) => `<div class="notif"><div class="ic"><svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M19 4C9 4 5 9 5 15c0 1.5.4 3 1 4l1.2-1.2C9 13 12.5 10 16 9c-3 1.8-6 5-7.6 9.6C9.4 19.5 10.7 20 12 20c6 0 8-7 7-16z"/></svg></div><div style="flex:1;min-width:0"><div class="meta"><b>${APP_NAME}</b><span>${["now","1h ago","3h ago"][i]}</span></div><p>${m}</p></div></div>`).join("")}
  </div>
  <section class="card" style="gap:10px">
    <p class="label">${APP_NAME} never sends</p>
    <ul class="never"><li>You haven't done anything today</li><li>Don't break your streak</li><li>You missed yesterday</li></ul>
  </section>
</div>`;
