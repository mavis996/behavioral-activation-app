/* ---------- Need help now? ----------
   Urgent help first, then "My safety plan" (the six core steps of a safety plan).
   Opened from the help pill, or automatically (openCrisis) when something they type matches CRISIS,
   or when the AI function flags it as a crisis (see features/split). The keyword list works even without the AI.

   The safety plan (S.plan) is filled in on a calmer day (V.planEdit). It is saved only on this phone
   (core/storage.js) and is never sent to the AI or anywhere else.
   Step 4 includes the trusted contact (S.settings.contactName/contactPhone);
   step 5 includes the crisis lines below.

   WORDING IS A DRAFT: every line on these two screens must be reviewed by a clinician
   (Laura or another clinician) before this ships. */
const CRISIS = /suicid|kill (my ?self|me)|\bkms\b|end (my life|it all)|take my (own )?life|self[- ]?harm|hurt(ing)? myself|cut(ting)? myself|overdose|(want|wanna|wish I could|going) to die|wish I (was|were) dead|better off (dead|without me)|don'?t want to (live|be alive|be here|exist|wake up)|no reason to live|(can'?t|cannot) go on|not worth living|nothing to live for/i;

/* Open the support screen for something they wrote (typed, or flagged by the AI). */
function openCrisis() { S.thinking = false; S.supportReason = "task"; S.from = "home"; go("support"); }

/* The six steps, in the order they are meant to be tried. key is the field in S.plan. */
const PLAN_STEPS = [
  { key: "signs", title: "Warning signs",
    ask: "What tells me a hard time might be starting?",
    hint: "For example: I stop answering messages. I stay in bed all day. I feel heavy and stuck." },
  { key: "self", title: "Things I can do on my own",
    ask: "Small things that help me feel a little calmer.",
    hint: "For example: Take a warm shower. Listen to one song. Step outside for a minute." },
  { key: "distract", title: "People and places that take my mind off things",
    ask: "Who or where helps me feel less alone, even without talking about how I feel?",
    hint: "For example: The park near home. A café. Texting my cousin about anything." },
  { key: "people", title: "People I can ask for help",
    ask: "People I can tell that I'm having a hard time.",
    hint: "For example: My sister, (555) 010-2233." },
  { key: "pros", title: "Professionals and crisis lines",
    ask: "People whose job is to help, any time.",
    hint: "" },
  { key: "space", title: "Making my space safer",
    ask: "Things I can put away, or ask someone to keep for me, while things are hard.",
    hint: "For example: Ask someone I trust to hold on to things I could use to hurt myself." },
];
const lines = v => (v || "").split("\n").map(x => x.trim()).filter(Boolean);
const telHref = v => `tel:${esc((v || "").replace(/[^\d+]/g, ""))}`;

/* What each step shows on the help screen (empty string if there's nothing for it yet). */
function planStepBody(step) {
  const p = S.plan, st = S.settings;
  const list = items => items.length ? `<ul class="plan-list">${items.map(x => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
  if (step.key === "people") {
    const contact = st.contactName || st.contactPhone
      ? `<div class="plan-contact"><b>${esc(st.contactName || "Someone I trust")}</b>${st.contactPhone ? ` <span class="num-sm">${esc(st.contactPhone)}</span> <a href="${telHref(st.contactPhone)}">Call</a>` : ""}</div>` : "";
    return contact + list(lines(p.people));
  }
  if (step.key === "pros") {
    const mine = p.proName || p.proPhone
      ? `<div class="plan-contact"><b>${esc(p.proName || "My therapist or doctor")}</b>${p.proPhone ? ` <span class="num-sm">${esc(p.proPhone)}</span> <a href="${telHref(p.proPhone)}">Call</a>` : ""}</div>` : "";
    return mine + `
      <div class="plan-line"><span class="num-sm">988</span><span class="small muted">Call or text. Suicide &amp; Crisis Lifeline (US), any time.</span></div>
      <div class="plan-line"><span class="num-sm">HOME to 741741</span><span class="small muted">Text. Crisis Text Line (US).</span></div>
      <p class="small">Outside the US? <a href="https://findahelpline.com" target="_blank" rel="noopener">findahelpline.com</a> lists free lines near you.</p>`;
  }
  return list(lines(p[step.key]));
}
const planHasOwn = () => ["signs", "self", "distract", "people", "pros", "space"].some(k => lines(S.plan[k]).length) || S.plan.proName || S.plan.proPhone;

V.support = () => {
  // Steps 4 and 5 always show (trusted contact and crisis lines are already there); others only once filled in.
  const shown = PLAN_STEPS.map((s, i) => ({ s, n: i + 1, body: planStepBody(s) })).filter(x => x.body || x.s.key === "people");
  const steps = shown.map(({ s, n, body }) => `<li class="plan-step">
      <span class="plan-n" aria-hidden="true">${n}</span>
      <div class="plan-body"><h3>${s.title}</h3>${body || `<p class="small muted">You can add someone you trust in Settings or in your plan.</p>`}</div>
    </li>`).join("");
  return `<div class="screen">
    <button class="back" data-act="supportBack">${I.back}Back</button>
    <h1>${S.supportReason === "task" ? "Thank you for telling me. You deserve support right now." : "You don't have to handle this alone."}</h1>
    <div class="support-card urgent">
      <span class="label">Right now</span>
      <p>Call or text <span class="num">988</span></p>
      <p class="small muted">Free and private, any time (US). If you're in danger right now, call your local emergency number (911 in the US).</p>
    </div>

    <section class="stack" style="gap:12px">
      <div class="row split" style="align-items:flex-end; flex-wrap:nowrap">
        <h2>My safety plan</h2>
        <button class="link" data-act="planEdit" style="flex:none; padding:4px 0">${planHasOwn() ? "Edit" : "Make my plan"}</button>
      </div>
      <p class="small muted">Go through these in order. If one doesn't help enough, move to the next.</p>
      ${planHasOwn() ? "" : `<div class="helps"><p>Fill in the rest of your plan on a calmer day, a little at a time. It's here when things get hard.</p>
        <button class="btn btn-soft" data-act="planEdit" style="min-height:50px">Make my plan</button></div>`}
      <ol class="plan">${steps}</ol>
    </section>
    <p class="small muted">Your plan stays on this phone and is never sent to the AI. Trusted contact is sample data in this prototype.</p>
  </div>`;
};

/* Filling in the plan: one short part per step. Saved as they type. */
V.planEdit = () => {
  const p = S.plan, st = S.settings;
  const area = (key, hint) => `<textarea id="plan-${key}" class="plan-in" data-plan="${key}" rows="3" placeholder="${esc(hint)}">${esc(p[key] || "")}</textarea>`;
  const sections = PLAN_STEPS.map((s, i) => {
    let extra = "";
    if (s.key === "people") extra = `
      <div class="plan-pair">
        <label class="field" for="planCName">Someone I trust<input id="planCName" data-set="contactName" value="${esc(st.contactName)}" autocomplete="off"></label>
        <label class="field" for="planCPhone">Phone<input id="planCPhone" data-set="contactPhone" value="${esc(st.contactPhone)}" inputmode="tel" autocomplete="off"></label>
      </div>
      <p class="small muted">Anyone else (one per line):</p>`;
    if (s.key === "pros") return `<section class="card plan-edit">
      <span class="label">Step ${i + 1}</span><h2>${s.title}</h2><p class="muted">${s.ask}</p>
      <div class="plan-pair">
        <label class="field" for="planProName">My therapist or doctor<input id="planProName" data-plan="proName" value="${esc(p.proName || "")}" placeholder="Name" autocomplete="off"></label>
        <label class="field" for="planProPhone">Phone<input id="planProPhone" data-plan="proPhone" value="${esc(p.proPhone || "")}" inputmode="tel" autocomplete="off"></label>
      </div>
      <p class="small muted">The crisis lines (988, and text HOME to 741741) are always in your plan.</p>
    </section>`;
    return `<section class="card plan-edit">
      <span class="label">Step ${i + 1}</span><h2>${s.title}</h2><p class="muted">${s.ask}</p>
      ${extra}${area(s.key, s.hint)}
    </section>`;
  }).join("");
  return `<div class="screen">
    <button class="back" data-act="planDone">${I.back}Back</button>
    <div class="stack" style="gap:6px">
      <h1>My safety plan</h1>
      <p class="muted">Fill this in on a calmer day, a little at a time. Any part can stay empty. It's saved as you type.</p>
      <p class="photo-note">${I.leaf}<span>Your plan stays on this phone. It is never sent to the AI.</span></p>
    </div>
    ${sections}
    <button class="btn btn-primary" data-act="planDone">Done</button>
  </div>`;
};

/* Save plan fields as they're typed (the contact fields use data-set, handled in core/main.js). */
document.addEventListener("input", e => {
  const k = e.target.dataset.plan;
  if (k) { S.plan[k] = e.target.value; saveState(); }
  else if (e.target.dataset.set) saveState();
});

Object.assign(ACT, {
  support() { S.supportReason = null; S.from = S.view; go("support"); },
  supportBack() { go(["gallery", "settings"].includes(S.from) ? S.from : "home"); },
  planEdit() { S.planFrom = S.view; go("planEdit"); },
  planDone() { go(S.planFrom === "settings" ? "settings" : "support"); },
});
