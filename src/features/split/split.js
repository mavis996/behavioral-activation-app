/* ---------- Split ----------
   A task broken into steps: check them off, edit/remove/replace one,
   "Smaller!" to break them down further, "Bigger" to undo.
   Used both for a new task (Save to today) and an existing one (See all steps).
   The step suggestions come from splitter.js (live AI if set up, canned steps otherwise). */

V.split = () => {
  const d = S.draft;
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
         <button class="link" data-act="setAside">Set this aside for now</button>`}
  </div>`;
};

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
function startDraft(title) {
  title = title.trim();
  if (!title) { toast("Type a little something, or tap an idea."); return; }
  if (CRISIS.test(title)) { S.supportReason = "task"; S.from = "home"; go("support"); return; }
  const d = S.draft = { id: uid++, title: title.charAt(0).toUpperCase() + title.slice(1), steps: [], history: [], isNew: true };
  S.openStep = S.editStep = null; S.thinking = true;
  go("split");
  // Wait at least a moment so the "thinking" shimmer doesn't just flash.
  Promise.all([splitTaskAI(title), new Promise(r => setTimeout(r, 650))]).then(([steps]) => {
    if (S.draft !== d) return; // they started something else meanwhile
    d.steps = steps; steps.forEach(s => s.fresh = true);
    S.thinking = false; render();
  });
}
const snapshot = steps => steps.map(s => ({ ...s }));

function commitEdit() {
  const inp = document.querySelector("[data-edit]");
  if (inp) { const s = findStep(inp.dataset.edit); const v = inp.value.trim(); if (v) { s.text = v; s.atom = false; } }
  S.editStep = null; render();
}

Object.assign(ACT, {
  splitBack() { S.draft && !S.draft.isNew ? go("home") : go("add"); },
  setAside() { S.tasks = S.tasks.filter(t => t !== S.draft); toast("Set aside. No problem."); go("home"); },
  splitCheck(e, el) {
    const s = findStep(el.dataset.step);
    s.done = !s.done;
    if (s.done) { recordDone(s.text, S.draft.title); toast("That counts. 3 pixels for your artwork."); }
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
    Object.assign(s, await altFor(d.title, s, d.steps), { fresh: true });
    delete s.pending; render();
  },
  addStep() { if (S.thinking) return; const s = mk("New step"); S.draft.steps.push(s); S.editStep = s.id; render(); },
  async smaller() {
    if (S.thinking) return;
    const d = S.draft, before = snapshot(d.steps);
    S.openStep = S.editStep = null; S.thinking = true; render();
    const out = await smallerSteps(d.title, d.steps);
    S.thinking = false;
    if (S.draft === d && out) { d.history.push(before); d.steps = out; }
    render();
    if (!out) toast("These are already really small. That's okay.");
  },
  bigger() { const d = S.draft; if (S.thinking || !d.history.length) return; d.steps = d.history.pop(); render(); },
  save() {
    if (S.thinking) return;
    const d = S.draft; d.isNew = false; S.tasks.push(d); S.draft = null;
    toast("Saved to today."); go("home");
  },
});
