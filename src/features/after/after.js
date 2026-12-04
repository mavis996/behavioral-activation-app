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
  S.last = { text: `“${t.title}”, all of it.`, taskId: t.id, kind: "finish" };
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

V.after = () => {
  const l = S.last || { text: "" };
  const t = l.taskId ? S.tasks.find(x => x.id === l.taskId) : null;
  let lower;
  if (S.afterStage === "mood") {
    lower = `<section class="card" style="gap:16px">
      <h2>How do you feel now?</h2>
      ${moodFaces("mood", "How do you feel now?", S.mood)}
      <button class="link" data-act="moodSkip">Skip</button>
    </section>`;
  } else {
    const pair = l.kind === "finish" && t && t.mood && t.mood.before && t.mood.after ? moodPair(t.mood.before.v, t.mood.after.v) : "";
    lower = `<section class="card fade-in" style="gap:16px">
      ${S.mood !== null ? `<p class="muted">Thanks for telling me.</p>` : ""}
      ${pair}
      <div class="px-count"><span class="dot"></span><span>You have <b>${S.pixels}</b> pixel${S.pixels === 1 ? "" : "s"} for your artwork.</span></div>
      <button class="btn btn-earth" data-go="gallery">Add to my artwork</button>
      <button class="btn btn-soft" data-go="home">Back home</button>
    </section>`;
  }
  return `<div class="screen center">
    <div class="after-hero fade-in" aria-hidden="true">${SCENES[1]}</div>
    <div class="stack" style="text-align:center; gap:8px">
      <h1>You did that. That's enough for now.</h1>
      <p class="muted">${esc(l.text)}</p>
    </div>
    ${lower}
  </div>`;
};

Object.assign(ACT, {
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
