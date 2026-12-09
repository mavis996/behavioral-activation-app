/* ---------- Split ----------
   A task broken into steps: check them off, edit/remove/replace one,
   "Smaller!" to break them down further, "Bigger" to undo.
   Used both for a new task (Save to today) and an existing one (tapping the next-step box).
   Before showing steps for a new task, the AI may stop to ask:
     - vague ("eat", "hydrate"): it can't tell what they mean, so it offers guesses (askScreen)
     - big ("make a game", "write an essay"): it knows what they mean but asks a few
       follow-up questions about the details, so the first steps fit (bigScreen)
   The step suggestions come from splitter.js (live AI if set up, canned steps otherwise). */

V.split = () => {
  const d = S.draft;
  if (d.ask && !S.thinking) return askScreen(d);
  if (d.big?.questions && !S.thinking) return bigScreen(d);
  const steps = S.thinking
    ? `<div class="thinking" aria-label="Breaking it into small steps"><div></div><div></div><div></div></div>`
    : `<ul class="steps">${d.steps.map(stepRow).join("")}</ul>`;
  return `<div class="screen">
    <button class="back" data-act="splitBack">${I.back}Back</button>
    <div class="orig"><span class="label">You'd like to</span><p class="t">${esc(d.title)}</p></div>
    <p class="ai-note">${I.spark}<span>Here's one way to break it down. You can change anything.</span></p>
    ${steps}
    <div class="row split">
      <button class="link" data-act="addStep" style="padding-left:0">+ Add a step</button>
      ${d.history.length ? `<button class="link" data-act="bigger" style="padding-right:0">Bigger</button>` : ""}
    </div>
    <button class="btn smaller" data-act="smaller">${I.shrink}Smaller!</button>
    ${d.isNew
      ? `<button class="btn btn-primary" data-act="save">Save to today</button>`
      : `<button class="btn btn-primary" data-act="splitBack">Back to today</button>
         <button class="link" data-act="setAside">Take this off today's list</button>`}
  </div>`;
};

/* The AI isn't sure what the task means: ask, offer its guesses, or let them say it their way. */
function askScreen(d) {
  return `<div class="screen">
    <button class="back" data-act="splitBack">${I.back}Back</button>
    <div class="orig"><span class="label">You'd like to</span><p class="t">${esc(d.title)}</p></div>
    <div class="ask-card fade-in">
      <p class="ai-note">${I.spark}<span>I'm not quite sure what this looks like for you.</span></p>
      <p class="ask-q">${esc(d.ask.question)}</p>
      ${d.ask.choices.length ? `<div class="suggest">${d.ask.choices.map((c, i) => `<button class="chip" data-act="askPick" data-i="${i}">${esc(c)}</button>`).join("")}</div>` : ""}
      <form id="askForm" class="ask-form">
        <input id="askIn" class="text-in" placeholder="Or say it your way…" autocomplete="off" aria-label="Say what you mean">
        <button class="btn btn-primary" type="submit" aria-label="Use this">${I.arrow.replace("<svg", '<svg width="22" height="22"')}</button>
      </form>
    </div>
    <button class="link" data-act="askSkip">Just give me some steps</button>
  </div>`;
}

/* A big project: a few follow-up questions with tappable answers (all optional), then steps. */
function bigScreen(d) {
  const b = d.big;
  return `<div class="screen">
    <button class="back" data-act="splitBack">${I.back}Back</button>
    <div class="orig"><span class="label">You'd like to</span><p class="t">${esc(d.title)}</p></div>
    <div class="ask-card fade-in">
      <p class="ai-note">${I.spark}<span>That's a big one. A few quick questions so the first steps fit you. Skip any you like.</span></p>
      ${b.questions.map((q, qi) => `<div class="big-q">
        <p class="big-q-t" id="bq-${qi}">${esc(q.question)}</p>
        ${q.choices.length ? `<div class="suggest" role="group" aria-labelledby="bq-${qi}">${q.choices.map((c, i) =>
          `<button class="chip" data-act="bigPick" data-q="${qi}" data-i="${i}" aria-pressed="${b.picks[qi] === i}">${esc(c)}</button>`).join("")}</div>` : ""}
      </div>`).join("")}
      <form id="bigForm" class="ask-form">
        <input id="bigIn" class="text-in" placeholder="Anything else I should know?" autocomplete="off" aria-label="Anything else I should know" value="${esc(b.note)}">
      </form>
      <button class="btn btn-primary" data-act="bigGo">Make my first steps</button>
    </div>
    <button class="link" data-act="bigSkip">Just give me some steps</button>
  </div>`;
}

function stepRow(s) {
  const open = S.openStep === s.id;
  const editing = S.editStep === s.id;
  const label = editing
    ? `<input class="edit-in" id="edit-${s.id}" value="${esc(s.text)}" aria-label="Edit step" data-edit="${s.id}">`
    : `<span class="st">${esc(s.text)}</span>`;
  return `<li class="step ${s.done ? "done" : ""} ${s.fresh ? "fresh" : ""} ${s.pending ? "pending" : ""}">
    <div class="step-main">
      <button class="check" role="checkbox" aria-checked="${s.done}" aria-label="${esc(s.text)}" data-act="splitCheck" data-step="${s.id}">${I.check}</button>
      ${label}
      ${editing ? `<button class="more" data-act="editDone" data-step="${s.id}" aria-label="Done editing">${I.check.replace("<svg", '<svg width="20" height="20"')}</button>`
                : `<button class="more" data-act="stepMenu" data-step="${s.id}" aria-label="Options for this step" aria-expanded="${open}">${I.dots}</button>`}
    </div>
    ${open && !editing ? `<div class="step-actions">
      <button data-act="edit" data-step="${s.id}">Edit</button>
      <button data-act="remove" data-step="${s.id}">Remove</button>
      <button data-act="nofit" data-step="${s.id}">This doesn't fit</button>
    </div>` : ""}
  </li>`;
}

function findStep(id) { return S.draft.steps.find(s => s.id === +id); }

/* Start a new task from typed text, an idea chip or the voice screen. */
/* opts is passed on to fillDraft, e.g. { sure: true } to always get steps. */
function startDraft(title, opts) {
  title = title.trim();
  if (!title) { toast("Type a little something, or tap an idea."); return; }
  if (CRISIS.test(title)) { openCrisis(); return; }
  S.draft = { id: uid++, title: cap(title), steps: [], history: [], isNew: true };
  S.openStep = S.editStep = null;
  go("split");
  fillDraft(S.draft, opts);
}
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

/* Ask for steps (or a clarifying question) and put them on the draft.
   opts: { answer } what they meant, or { sure: true } to skip asking. */
function fillDraft(d, opts = {}) {
  d.ask = null; if (d.big) d.big.questions = null; S.thinking = true; render();
  // Wait at least a moment so the "thinking" shimmer doesn't just flash.
  Promise.all([splitTaskAI(d.title, opts), new Promise(r => setTimeout(r, 650))]).then(([r]) => {
    if (S.draft !== d) return; // they started something else meanwhile
    if (r.crisis) { openCrisis(); return; }
    S.thinking = false;
    if (r.question) d.ask = r;
    else if (r.questions) d.big = { questions: r.questions, picks: [], note: "" };
    else { d.steps = r.steps; r.steps.forEach(s => s.fresh = true); }
    render();
  });
}

/* Task text sent with "Smaller!" and "This doesn't fit", including what they said they meant. */
const aiTask = d => d.meant ? `${d.title} (${d.meant})` : d.title;

/* They typed what they meant on the ask screen. */
function answerAsk(text) {
  text = text.trim();
  if (!text) { toast("Type a few words, or tap one of the ideas."); return; }
  if (CRISIS.test(text)) { openCrisis(); return; }
  S.draft.meant = text;
  fillDraft(S.draft, { answer: text });
}
/* They're done with the big-project questions: send the picked answers and anything they typed. */
function answerBig() {
  const d = S.draft, b = d.big;
  const note = b.note.trim();
  if (note && CRISIS.test(note)) { openCrisis(); return; }
  const parts = b.questions.map((q, qi) => b.picks[qi] != null ? `${q.question} ${q.choices[b.picks[qi]]}` : "").filter(Boolean);
  if (note) parts.push(note);
  if (!parts.length) { fillDraft(d, { sure: true, big: true }); return; }
  d.meant = parts.join("; ");
  fillDraft(d, { answer: d.meant, big: true });
}
const snapshot = steps => steps.map(s => ({ ...s }));

function commitEdit() {
  const inp = document.querySelector("[data-edit]");
  if (inp) {
    const s = findStep(inp.dataset.edit), v = inp.value.trim();
    if (CRISIS.test(v)) { S.editStep = null; openCrisis(); return; }
    if (v) { s.text = v; s.atom = false; }
  }
  S.editStep = null; render();
}

Object.assign(ACT, {
  askPick(e, el) { const d = S.draft; d.title = cap(d.ask.choices[+el.dataset.i]); fillDraft(d, { sure: true }); },
  askSkip() { fillDraft(S.draft, { sure: true }); },
  bigPick(e, el) { const b = S.draft.big, q = +el.dataset.q, i = +el.dataset.i; b.picks[q] = b.picks[q] === i ? null : i; render(); },
  bigGo() { answerBig(); },
  bigSkip() { fillDraft(S.draft, { sure: true, big: true }); },
  splitBack() { S.draft && !S.draft.isNew ? go("home") : go("add"); },
  setAside() { if (S.draft.suggested) S.suggest.offDay = dayNum(); S.tasks = S.tasks.filter(t => t !== S.draft); toast("Taken off today's list. No problem."); go("home"); },
  splitCheck(e, el) {
    const d = S.draft, s = findStep(el.dataset.step);
    s.done = !s.done;
    if (s.done) {
      startTask(d);
      recordDone(s.text, d.title, d.id);
      // A saved task whose last step just got checked: finish it (with the "after" mood).
      if (!d.isNew && d.steps.every(x => x.done)) { finishTask(d); return; }
      toast(isLearning() ? "That counts." : "That counts. 3 pixels for your artwork.");
    }
    else {
      const k = S.doneLog.map(d => d.text).lastIndexOf(s.text);
      if (k > -1) S.doneLog.splice(k, 1);
      S.pixels = Math.max(0, S.pixels - 3);
      for (let k = 0; k < 3 && S.earned.length && S.earned[S.earned.length - 1].text === s.text; k++) S.earned.pop();
    }
    render();
  },
  stepMenu(e, el) { S.openStep = S.openStep === +el.dataset.step ? null : +el.dataset.step; render(); },
  edit(e, el) { S.editStep = +el.dataset.step; S.openStep = null; render(); },
  editDone() { commitEdit(); },
  remove(e, el) {
    if (S.draft.steps.length <= 1) { toast("Let's keep at least one step."); return; }
    S.draft.steps = S.draft.steps.filter(s => s.id !== +el.dataset.step); S.openStep = null; render();
  },
  async nofit(e, el) {
    const d = S.draft, s = findStep(el.dataset.step);
    if (s.pending) return;
    s.pending = true; S.openStep = null; render();
    toast("Thanks, I'll adjust.");
    const alt = await altFor(aiTask(d), s, d.steps);
    delete s.pending;
    if (alt.crisis) { if (S.draft === d) openCrisis(); return; }
    Object.assign(s, alt, { fresh: true });
    render();
  },
  addStep() { if (S.thinking) return; const s = mk("New step"); S.draft.steps.push(s); S.editStep = s.id; render(); },
  async smaller() {
    if (S.thinking) return;
    const d = S.draft, before = snapshot(d.steps);
    S.openStep = S.editStep = null; S.thinking = true; render();
    const out = await smallerSteps(aiTask(d), d.steps);
    if (out && out.crisis) { if (S.draft === d) openCrisis(); else S.thinking = false; return; }
    S.thinking = false;
    if (S.draft === d && out) { d.history.push(before); d.steps = out; }
    render();
    if (!out) toast("These are already really small. That's okay.");
  },
  bigger() { const d = S.draft; if (S.thinking || !d.history.length) return; d.steps = d.history.pop(); render(); },
  save() {
    if (S.thinking || S.draft.ask || S.draft.big?.questions) return;
    const d = S.draft; d.isNew = false; S.tasks.push(d); S.draft = null;
    if (d.steps.length && d.steps.every(x => x.done)) { finishTask(d); return; } // all checked while planning
    toast("Saved to today."); go("home");
  },
});
