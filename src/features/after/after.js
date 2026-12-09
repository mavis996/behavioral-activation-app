/* ---------- Moods and the moment after ----------
   Mood is asked at most twice per task, and both are optional:
     - when they tap "Start" on a task (SHEETS.startMood, from features/home)
     - when the task's last step is done (the "mood" stage of V.after)
   The pair is kept on the task (t.mood = { before, after }, each { v, at }) and in S.finished,
   a log that outlives the task, so the pixel notes and "What helps you" can show the change.
   A single step or a care tile gets the calm moment and its pixels, with no mood question. */

const face = (i, size = 40) => {
  const curve = 26 + (i - 2) * 3.2;
  const tint = ["var(--line)", "var(--sand)", "var(--sand)", "var(--leaf-soft)", "var(--leaf-soft)"][i];
  return `<svg viewBox="0 0 40 40" width="${size}" height="${size}" aria-hidden="true"><circle cx="20" cy="20" r="18" style="fill:${tint}"/><circle cx="14.5" cy="17" r="2" style="fill:var(--ink)"/><circle cx="25.5" cy="17" r="2" style="fill:var(--ink)"/><path d="M13 26 Q20 ${curve} 27 26" style="stroke:var(--ink);stroke-width:2;fill:none;stroke-linecap:round"/></svg>`;
};
/* Plain words that work both before and after a task. */
const MOOD_LABELS = ["very low", "low", "so-so", "fairly okay", "okay"];

/* The five faces as buttons. act is the action each face runs; data-v is 0 (very low) to 4 (okay). */
const moodFaces = (act, label, selected = null) => `
  <div class="faces" role="group" aria-label="${label}">
    ${[0, 1, 2, 3, 4].map(i => `<button class="face" data-act="${act}" data-v="${i}" aria-label="${MOOD_LABELS[i]}" aria-pressed="${selected === i}">${face(i, 52)}</button>`).join("")}
  </div>
  <div class="face-labels"><span>${MOOD_LABELS[0]}</span><span>${MOOD_LABELS[4]}</span></div>`;

/* "When you started → Now", for a task with both moods. No judgement either way. */
function moodPair(before, after) {
  const side = (v, when) => `<div class="mood-side">${face(v, 44)}<span class="small muted">${when}</span><b>${MOOD_LABELS[v]}</b></div>`;
  return `<div class="mood-pair" role="img" aria-label="When you started: ${MOOD_LABELS[before]}. Now: ${MOOD_LABELS[after]}.">
    ${side(before, "When you started")}<span class="mood-arrow" aria-hidden="true">→</span>${side(after, "Now")}
  </div>`;
}

/* A task counts as started once they tap Start (with or without a mood) or check any step. */
const isStarted = t => !!(t.startedAt || t.steps.some(s => s.done));
function startTask(t, before) {
  if (!t.startedAt) t.startedAt = Date.now();
  if (before != null) (t.mood ||= {}).before = { v: before, at: Date.now() };
}

/* The last step is done: go to the calm moment and ask how they feel now. */
function finishTask(t) {
  t.finishedAt = Date.now();
  S.last = { text: t.title, taskId: t.id, kind: "finish", first: isLearning() };
  S.afterStage = "mood"; S.mood = null; go("after");
}
/* Keep the finished pair in the log (after is null if they skipped). */
function logFinish(t, after) {
  if (after != null) (t.mood ||= {}).after = { v: after, at: Date.now() };
  const before = t.mood && t.mood.before ? t.mood.before.v : null;
  S.finished.push({ id: t.id, title: t.title, before, after, at: Date.now() });
}
/* The newest before/after pair for a task id, from the task itself or the log. */
function moodFor(id) {
  const rec = [...S.finished].reverse().find(f => f.id === id);
  return rec && rec.before != null && rec.after != null ? rec : null;
}

/* A finished task: a flower in full bloom (a step or care tile gets a simple check instead). */
const BLOOM = `<svg viewBox="0 0 200 150" aria-hidden="true">
  <ellipse cx="100" cy="138" rx="78" ry="8" style="fill:var(--leaf-soft)"/>
  <path d="M100 136 C100 110 99 86 100 60 M70 136 C70 118 66 104 62 92 M130 136 C130 118 134 106 140 96" style="stroke:var(--leaf);stroke-width:4;fill:none;stroke-linecap:round"/>
  <path d="M100 104 C82 104 74 92 72 80 C88 80 98 90 100 104z M100 92 C118 92 126 80 128 68 C112 68 102 78 100 92z" style="fill:var(--leaf)"/>
  ${[[100, 50, "var(--clay)"], [60, 84, "var(--sand)"], [142, 88, "var(--sand)"]].map(([x, y, c]) =>
    [0, 72, 144, 216, 288].map(r => `<ellipse cx="${x}" cy="${y - 11}" rx="7" ry="11" transform="rotate(${r} ${x} ${y})" style="fill:${c};opacity:.9"/>`).join("") +
    `<circle cx="${x}" cy="${y}" r="6" style="fill:var(--leaf)"/>`).join("")}
</svg>`;

/* The pixels and the way on: shown after any step, care tile or finished task (once the mood is answered). */
const pixelsLine = () => `You have <b>${S.pixels}</b> pixel${S.pixels === 1 ? "" : "s"} for your artwork.`;
const afterActions = (homeFirst, withCount = true) => `
  ${withCount ? `<div class="px-count"><span class="dot"></span><span>${pixelsLine()}</span></div>` : ""}
  ${homeFirst
    ? `<button class="btn btn-primary" data-go="home">Back home</button><button class="btn btn-soft" data-go="gallery">Add to my artwork</button>`
    : `<button class="btn btn-earth" data-go="gallery">Add to my artwork</button><button class="btn btn-soft" data-go="home">Back home</button>`}`;

V.after = () => {
  const l = S.last || { text: "" };
  return l.kind === "finish" ? finishedScreen(l) : stepScreen(l);
};

/* One step (or a care tile): small and quiet. The next step is offered, never pushed.
   The pixel count sits quietly in the top corner, so the focus stays on the task. */
function stepScreen(l) {
  const care = l.kind === "care";
  // Before the first finished task there is no artwork yet: no pixel count, just "Back home".
  const art = !isLearning();
  return `${art ? `<p class="px-corner"><span class="dot" aria-hidden="true"></span><span>${pixelsLine()}</span></p>` : ""}
  <div class="screen center after-step">
    <div class="step-mark fade-in" aria-hidden="true">${I.check}</div>
    <div class="stack" style="text-align:center; gap:6px">
      <span class="label">${care ? "Taking care of you" : "One step done"}</span>
      <h1>${esc(l.text)}</h1>
      <p class="muted">${care ? "That counts." : "That counts. You can stop here. The next step will wait."}</p>
    </div>
    ${l.next ? `<button class="next-step next-tap" data-act="homeCheck" data-task="${l.taskId}" data-step="${l.nextId}" aria-label="I did this step too: ${esc(l.next)}">
        <span class="next-body"><span class="label">Next small step, if you like</span><span class="text">${esc(l.next)}</span><span class="small muted">Tap when you've done it</span></span>
        <span class="next-check" aria-hidden="true">${I.check}</span>
      </button>` : ""}
    <section class="stack" style="gap:12px">${art ? afterActions(!care, false) : `<button class="btn btn-primary" data-go="home">Back home</button>`}</section>
  </div>`;
}

/* After the very first finished task: "Back home" opens a sheet over Home that points out the new
   Gallery button in the bottom bar (hidden until now, see core/render.js). */
const navIcon = k => $nav.querySelector(`[data-go="${k}"] svg`).outerHTML;
SHEETS.galleryIntro = () => `<div class="sheet-bg" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="A new button: Gallery">
    <div class="nav-demo" aria-hidden="true">
      <span>${navIcon("home")}Home</span>
      <span class="new">${navIcon("gallery")}Gallery<b>New</b></span>
      <span>${navIcon("settings")}Settings</span>
    </div>
    <div class="stack" style="gap:6px">
      <h2>A new button: Gallery</h2>
      <p class="muted">Each small step you do adds a little to a picture there. Have a look whenever you like.</p>
    </div>
    <button class="btn btn-primary" data-act="closeSheet">Okay</button>
  </div></div>`;

/* The whole task: its own moment, the steps they did, then the mood and the before/after pair. */
function finishedScreen(l) {
  const t = S.tasks.find(x => x.id === l.taskId);
  const steps = t ? t.steps.filter(s => s.done) : [];
  let lower;
  if (S.afterStage === "mood") {
    lower = `<section class="card" style="gap:16px">
      <h2>How do you feel now?</h2>
      ${moodFaces("mood", "How do you feel now?", S.mood)}
      <button class="link" data-act="moodSkip">Skip</button>
    </section>`;
  } else {
    const pair = t && t.mood && t.mood.before && t.mood.after ? moodPair(t.mood.before.v, t.mood.after.v) : "";
    lower = `<section class="card fade-in" style="gap:16px">
      ${S.mood !== null ? `<p class="muted">Thanks for telling me.</p>` : ""}
      ${pair}
      ${l.first ? `<button class="btn btn-primary" data-act="firstHome">Back home</button>` : afterActions(false)}
    </section>`;
  }
  return `<div class="screen after-finish">
    <div class="bloom fade-in">${BLOOM}</div>
    <div class="stack" style="text-align:center; gap:6px">
      <span class="label">Task finished</span>
      <h1>You finished “${esc(t ? t.title : l.text)}”.</h1>
      <p class="muted">That's enough for now.</p>
    </div>
    ${steps.length ? `<section class="stack" style="gap:8px"><p class="label">What you did</p>
      <ul class="done-list">${steps.map(s => `<li>${I.leaf}<span>${esc(s.text)}</span></li>`).join("")}</ul></section>` : ""}
    ${lower}
  </div>`;
}

Object.assign(ACT, {
  firstHome() { go("home"); S.sheet = "galleryIntro"; render(); },
  mood(e, el) {
    const v = +el.dataset.v, t = S.last && S.tasks.find(x => x.id === S.last.taskId);
    S.mood = v;
    if (t) logFinish(t, v);
    S.afterStage = "art"; render();
  },
  moodSkip() {
    const t = S.last && S.tasks.find(x => x.id === S.last.taskId);
    if (t) logFinish(t, null);
    S.mood = null; S.afterStage = "art"; render();
  },
});
