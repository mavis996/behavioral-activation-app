/* ---------- Settings ----------
   Notifications, which care tiles show, private learning, a trusted contact,
   and the prototype tools. The contact fields save through the input listener in core/main.js. */

V.settings = () => {
  const st = S.settings;
  const helps = (() => {
    const good = S.moods.filter(m => m.v >= 3 && m.text);
    if (good.length) return `<p class="big">You felt a bit lighter after “${esc(lower1(good[good.length - 1].text))}”.</p><p class="small muted">From this session.</p>`;
    return `<p class="big">You often felt a bit better after going outside.</p><p class="small muted">Example. This fills in as you use the app.</p>`;
  })();
  return topbar() + `<div class="screen">
    <h1>Settings</h1>

    <section class="card set-group">
      <h2>Notifications</h2>
      <div class="toggle-row"><div><p>Little nudges</p><p class="small muted">Only kind ones. You can turn them off anytime.</p></div>
        <button class="switch" role="switch" aria-checked="${st.notif}" aria-label="Notifications" data-act="toggle" data-k="notif"></button></div>
      <p class="label">When</p>
      <div class="suggest">${["Morning","Midday","Evening"].map(t => `<button class="chip" ${st.notif ? "" : "disabled"} aria-pressed="${st.times.includes(t)}" data-act="time" data-t="${t}">${t}</button>`).join("")}</div>
      <p class="label">Tone</p>
      <div class="seg">${["Gentle","Just the facts","A bit cheerful"].map(t => `<button aria-pressed="${st.tone === t}" data-act="tone" data-t="${t}">${t}</button>`).join("")}</div>
      <button class="btn btn-soft" data-go="notifs">See sample notifications</button>
    </section>

    <section class="card set-group">
      <h2>Taking care of you</h2>
      <p class="small muted">Pick what shows on Home. Reminders never mention the bathroom.</p>
      <div class="suggest">${BASICS.map(b => `<button class="chip" aria-pressed="${st.basics.includes(b.k)}" data-act="basic" data-k="${b.k}">${b.tile}</button>`).join("")}</div>
    </section>

    <section class="card set-group">
      <h2>Learning</h2>
      <div class="toggle-row"><div><p>Let the app learn from your tasks and mood to make better suggestions?</p></div>
        <button class="switch" role="switch" aria-checked="${st.tracking}" aria-label="Learning from tasks and mood" data-act="toggle" data-k="tracking"></button></div>
      <p class="small muted">It looks at when you did things and how you felt, to show what helps. This stays on your phone.</p>
      ${st.tracking ? `<div class="helps fade-in"><span class="label">What helps you</span>${helps}</div>` : ""}
    </section>

    <section class="card set-group">
      <h2>Your privacy</h2>
      <ul class="privacy">
        <li>${I.leaf}<span>Your tasks, moods and artwork are saved only on this phone.</span></li>
        <li>${I.leaf}<span>${AI_URL
          ? "Photos you use for artwork stay on your phone, unless you tap “Try an AI version”. That sends the photo to Google's Gemini."
          : "Photos you use for artwork never leave your phone."}</span></li>
        ${AI_URL ? `<li>${I.spark}<span>To suggest steps, the tasks you type are sent to Google's Gemini AI. Google may keep them. Leave out names and private details.</span></li>` : ""}
      </ul>
    </section>

    <section class="card set-group">
      <h2>Someone you trust</h2>
      <p class="small muted">Optional. Only shown on the “Need help now?” screen.</p>
      <label class="field" for="cName">Name<input id="cName" data-set="contactName" value="${esc(st.contactName)}" autocomplete="off"></label>
      <label class="field" for="cPhone">Phone<input id="cPhone" data-set="contactPhone" value="${esc(st.contactPhone)}" inputmode="tel" autocomplete="off"></label>
    </section>

    <section class="stack" style="gap:8px">
      <p class="label">Prototype tools</p>
      <button class="btn btn-soft" data-act="reopen">Open the app again</button>
      <button class="btn btn-soft" data-act="clear">Show an empty Home</button>
      <button class="btn btn-soft" data-act="startOver">Start over</button>
      <p class="small muted">Your tasks, artwork and settings are saved only on this device. Start over clears them.</p>
    </section>
  </div>`;
};

Object.assign(ACT, {
  basic(e, el) { const k = el.dataset.k, a = S.settings.basics; a.includes(k) ? a.splice(a.indexOf(k), 1) : a.push(k); render(); },
  toggle(e, el) { const k = el.dataset.k; S.settings[k] = !S.settings[k]; render(); },
  time(e, el) { const t = el.dataset.t, a = S.settings.times; a.includes(t) ? a.splice(a.indexOf(t), 1) : a.push(t); render(); },
  tone(e, el) { S.settings.tone = el.dataset.t; render(); },
  reopen() { S.opens++; S.openIdx++; giveOpenGift(true); go("opening"); }, // prototype tool: always gives a fresh gift
  clear() { S.tasks = []; go("home"); },
  startOver() { if (confirm("Clear everything saved on this device and start fresh?")) clearSaved(); },
});
