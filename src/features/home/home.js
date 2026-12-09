/* ---------- Home ----------
   "Today's small things": one card per task showing its next small step,
   the "Things you did today" list, and the "How this app works" sheet.
   The "Taking care of you" tiles live in features/care. */

/* Until someone finishes their first task, Home shows only their own tasks (or the big plus):
   no daily suggestion, no care pills, no "done today" line, no "?" button, and no artwork anywhere
   (no Gallery tab, pixel counts or artwork mentions). They also skip the opening screen (core/main.js).
   Finishing the first task introduces Gallery with a short sheet (features/after),
   and the care pills with a one-time tip (features/care). */
const isLearning = () => !S.finished.length;

V.home = () => {
  const learning = isLearning();
  if (!learning) refreshSuggestion();
  const tasks = S.tasks;
  const care = learning ? "" : careSection();
  // What they did today: one quiet line near the top that opens the full list. Never shown at zero.
  const n = S.doneLog.length;
  const doneLine = n && !learning ? `<button class="done-line" data-act="doneList">${I.leaf}<span>${n} small thing${n === 1 ? "" : "s"} done today</span><span class="chev" aria-hidden="true">›</span></button>` : "";
  let body;
  if (!tasks.length) {
    body = `${doneLine}${care}<div class="empty">
      <h1>Nothing here yet.</h1>
      <p class="muted">Want to add one small thing?</p>
      <button class="plus-big" data-go="add" aria-label="Add one small thing">${I.plus}</button>
    </div>`;
  } else {
    // One line of guidance where people land. Nothing extra once everything is done.
    const open = tasks.filter(nextStep);
    const guide = !open.length ? ""
      : open.some(isStarted) ? "Do the next small step below, or add your own."
      : "Start with the small thing below, or add your own.";
    body = `<div class="stack" style="gap:6px"><h1>Today's small things</h1>${guide ? `<p class="muted guide">${guide}</p>` : ""}${doneLine}</div>
    ${care}
    <div class="stack" style="gap:16px">${orderedTasks().map(taskCard).join("")}</div>
    <button class="btn btn-soft" data-go="add">${I.plus.replace("<svg", '<svg width="20" height="20"')}Add one small thing</button>`;
  }
  return topbar(learning ? "" : `<button class="icon-btn" data-act="how" aria-label="How ${APP_NAME} works">?</button>`) +
    `<div class="screen">${body}</div>`;
};

/* The full list of what they did today, from the line at the top of Home. */
SHEETS.doneList = () => `<div class="sheet-bg" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="What you did today" style="max-height:80%; overflow-y:auto">
    <h2>What you did today</h2>
    <ul class="done-list">${S.doneLog.map(d => `<li>${I.leaf}<span>${esc(d.text)}</span></li>`).join("")}</ul>
    <p class="small muted">Every one of these counts.</p>
    <button class="btn btn-primary" data-act="closeSheet">Close</button>
  </div></div>`;

function taskCard(t) {
  const next = nextStep(t), resting = !next && t.steps.some(s => !s.done);
  const doneCount = t.steps.filter(s => s.done).length;
  const inner = next ? `
      <button class="next-step next-step-link" data-act="open" data-task="${t.id}" aria-label="Next small step: ${esc(next.text)}. See all steps">
        <span class="next-step-body"><span class="label">Next small step</span>
        <span class="text">${esc(next.text)}</span></span>
        <span class="chev">${I.chevron}</span>
      </button>
      <div class="tip-anchor">${!isStarted(t) && showStartTip(t) ? startTip : ""}
        <div class="action-row">
          <button class="btn btn-soft btn-skip" data-act="skip" data-task="${t.id}" data-step="${next.id}" aria-label="Skip this step for today">Skip${I.skip}</button>
          ${isStarted(t)
            ? `<button class="btn btn-primary" data-act="homeCheck" data-task="${t.id}" data-step="${next.id}">${I.check.replace("<svg", '<svg width="22" height="22"')}I did this step</button>`
            : `<button class="btn btn-primary ${showStartTip(t) ? "glow" : ""}" data-act="start" data-task="${t.id}">${I.play.replace("<svg", '<svg width="20" height="20"')}Start</button>`}
        </div>
      </div>`
    : resting ? `<div class="next-step done-box rest-box">
        <span class="next-step-body"><span class="text">Resting until tomorrow.</span><span class="muted small">You skipped the rest for today. That's okay.</span></span>
        <button class="link" data-act="unskip" data-task="${t.id}">Bring it back</button>
      </div>`
    : `<button class="next-step next-step-link done-box" data-act="open" data-task="${t.id}" aria-label="You did this today. That's enough. Really. See the steps">
        <span class="next-step-body"><span class="text">You did this today.</span><span class="muted small">That's enough. Really.</span></span>
        <span class="chev">${I.chevron}</span>
      </button>`;
  const title = `<button class="task-title" data-act="open" data-task="${t.id}">${esc(t.title)}</button>`;
  return `<article class="card${next || resting ? "" : " card-done"}">
    ${t.suggested ? `<span class="label">${t.why ? "Something that helped you before" : "A gentle suggestion"}</span>` : ""}
    ${next || resting ? title : `<div class="task-title-row">${title}<span class="done-check" aria-label="Done">${I.check}</span></div>`}
    ${t.suggested && t.why ? `<p class="small muted">${esc(t.why)}</p>` : ""}
    ${t.suggested && !isStarted(t) ? `<button class="link suggest-other" data-act="suggestOther">Suggest something else</button>` : ""}
    ${doneCount && next ? `<p class="small muted">${I.leaf.replace("<svg", '<svg width="14" height="14" style="vertical-align:-2px;color:var(--leaf)"')} ${doneCount === 1 ? "One step done already." : doneCount + " steps done already."}</p>` : ""}
    ${inner}
  </article>`;
}

SHEETS.how = () => `<div class="sheet-bg" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="How ${APP_NAME} works">
    <h2>How ${APP_NAME} works</h2>
    <ul class="how"><li><span>1</span>Pick one small thing you'd like to do.</li><li><span>2</span>We break it into tiny steps. Make them smaller anytime.</li><li><span>3</span>Do one step if you want. That counts.</li></ul>
    <button class="btn btn-primary" data-act="closeSheet">Okay</button></div></div>`;

function findTask(id) { return S.tasks.find(t => t.id === +id); }

/* Skip sets a step aside until tomorrow: it stays in the task, but Home offers the next one.
   A step skipped on an earlier day counts as not skipped again. */
const skippedToday = s => s.skipped === dayKey();
const nextStep = t => t.steps.find(s => !s.done && !skippedToday(s));

/* Home order: the person's own tasks first (newest on top), then the app's suggestion,
   then tasks resting until tomorrow, then anything already finished today. */
function orderedTasks() {
  const rank = t => t.steps.every(s => s.done) ? 3 : !nextStep(t) ? 2 : t.suggested ? 1 : 0;
  return [...S.tasks].sort((a, b) => rank(a) - rank(b) || (rank(a) === 0 ? b.id - a.id : 0));
}

/* First visit only: a small bubble pointing at Start on the first task that hasn't started.
   Gone for good once they tap Start or "Got it", or if they've used the app before. */
const usedBefore = () => S.finished.length > 0 || S.tasks.some(isStarted);
function showStartTip(t) {
  if (S.tips.start || usedBefore()) return false;
  return t === orderedTasks().find(x => !isStarted(x) && nextStep(x));
}
const startTip = `<div class="tip" role="note">
    <p>Tap <b>Start</b> when you're ready. You can stop anytime.</p>
    <button class="link" data-act="tipDone">Got it</button>
  </div>`;

/* Tapping Start: an optional "before" mood. Closing the sheet leaves the task as it was. */
SHEETS.startMood = () => `<div class="sheet-bg ${S.startPick !== null ? "still" : ""}" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="Before you start" style="max-height:92%; overflow-y:auto">
    <h2>Before you start, how do you feel?</h2>
    <p class="small muted">Only if you like. Later you can see how small things change how you feel.</p>
    ${moodFaces("startMood", "How do you feel before you start?", S.startPick)}
    ${S.startPick !== null ? moodWordsBlock("startDone", "Start") : ""}
    <button class="link" data-act="startSkip">Skip</button>
  </div></div>`;

Object.assign(ACT, {
  how() { S.sheet = "how"; render(); },
  start(e, el) { S.tips.start = true; S.startTask = +el.dataset.task; S.startPick = null; S.moodWords = []; S.sheet = "startMood"; render(); },
  tipDone() { S.tips.start = true; render(); },
  doneList() { S.sheet = "doneList"; render(); },
  careTipDone() { S.tips.care = true; render(); },
  startMood(e, el) { S.startPick = +el.dataset.v; render(); }, // then optional words, then Start
  startDone() {
    const t = findTask(S.startTask); if (!t) return;
    startTask(t, S.startPick, S.moodWords);
    S.sheet = null; S.startPick = null; S.moodWords = []; toast("Thanks. Here's your first small step."); render();
  },
  startSkip() { const t = findTask(S.startTask); if (t) startTask(t); S.sheet = null; render(); },
  homeCheck(e, el) {
    const t = findTask(el.dataset.task), s = t.steps.find(x => x.id === +el.dataset.step);
    startTask(t);
    s.done = true; recordDone(s.text, t.title, t.id);
    if (t.steps.every(x => x.done)) { finishTask(t); return; }
    // One step: the calm moment and its pixels, no mood question.
    const next = nextStep(t);
    S.last = { text: s.text, next: next && next.text, nextId: next && next.id, taskId: t.id, kind: "step" };
    S.afterStage = "art"; S.mood = null; go("after");
  },
  skip(e, el) {
    const t = findTask(el.dataset.task), s = t.steps.find(x => x.id === +el.dataset.step);
    s.skipped = dayKey();
    toast(nextStep(t) ? "Okay. That one can wait until tomorrow." : "Okay. This can rest until tomorrow.");
    render();
  },
  unskip(e, el) {
    findTask(el.dataset.task).steps.forEach(s => { delete s.skipped; });
    render();
  },
  open(e, el) { const t = findTask(el.dataset.task); S.draft = Object.assign(t, { isNew: false }); S.openStep = S.editStep = null; go("split"); },
});
