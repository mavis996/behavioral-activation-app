/* ---------- Add a task ----------
   Type it, pick an idea, or "say it" on the simulated voice screen.
   Every path ends in startDraft() (features/split), which opens the Split screen. */

V.add = () => `<div class="screen">
  <button class="back" data-go="home">${I.back}Back</button>
  <h1>What's one thing you'd like to do?</h1>
  <form id="addForm" class="stack">
    <label for="taskIn" class="small muted">It can be really small.</label>
    <input id="taskIn" class="text-in" placeholder="Type here…" autocomplete="off">
    <button class="btn btn-primary" type="submit">Next${I.arrow.replace("<svg", '<svg width="22" height="22"')}</button>
    ${AI_URL ? `<p class="ai-note">${I.spark}<span>An AI (Google Gemini) helps break this into steps, so what you type is sent to it. Leave out names and private details.</span></p>` : ""}
  </form>
  <p class="or">or say it</p>
  <button class="mic-big" data-go="voice" aria-label="Say it out loud">${I.mic}</button>
  <div class="stack" style="gap:10px">
    <p class="label">Some ideas, if you like</p>
    <div class="suggest">${["Drink some water","Go for a walk","Take a shower","Eat a snack","Reply to a message"].map(s => `<button class="chip" data-act="idea" data-text="${s}">${s}</button>`).join("")}</div>
  </div>
</div>`;

V.voice = () => `<div class="voice">
  <button class="back" data-go="add" style="align-self:flex-start">${I.back}Back</button>
  <h1>Say what you want to do</h1>
  <div class="wave" aria-hidden="true">${[0,.15,.3,.1,.45,.2,.35,.05,.25].map(d => `<span style="animation-delay:${d}s"></span>`).join("")}</div>
  <p class="transcript" id="transcript" aria-live="polite">${S.voiceText ? `“${esc(S.voiceText)}”` : `<span class="muted small">Listening…</span>`}</p>
  <button class="arrow-btn" data-act="voiceGo" aria-label="Continue">${I.arrow}</button>
</div>`;

/* Simulated listening: called whenever something navigates to the voice screen. */
function startListening() {
  S.voiceText = "";
  setTimeout(() => { if (S.view === "voice") { S.voiceText = "Go for a walk"; const t = document.getElementById("transcript"); if (t) t.textContent = "“Go for a walk”"; } }, 1800);
}

Object.assign(ACT, {
  idea(e, el) { startDraft(el.dataset.text, { sure: true }); }, // our own ideas are clear: never ask what they mean
  voiceGo() { startDraft(S.voiceText || "Go for a walk"); },
});
