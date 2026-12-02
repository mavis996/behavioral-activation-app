/* ---------- Need help now? ----------
   Crisis lines and the trusted contact. Opened from the help pill,
   or automatically (openCrisis) when something they type matches CRISIS, or when the AI
   function flags it as a crisis (see features/split). The keyword list works even without the AI. */
const CRISIS = /suicid|kill (my ?self|me)|\bkms\b|end (my life|it all)|take my (own )?life|self[- ]?harm|hurt(ing)? myself|cut(ting)? myself|overdose|(want|wanna|wish I could|going) to die|wish I (was|were) dead|better off (dead|without me)|don'?t want to (live|be alive|be here|exist|wake up)|no reason to live|(can'?t|cannot) go on|not worth living|nothing to live for/i;

/* Open the support screen for something they wrote (typed, or flagged by the AI). */
function openCrisis() { S.thinking = false; S.supportReason = "task"; S.from = "home"; go("support"); }

V.support = () => {
  const st = S.settings;
  const contact = st.contactName || st.contactPhone
    ? `<div class="support-card"><span class="label">Someone you trust</span><p style="font-size:19px">${esc(st.contactName || "Your contact")}</p>
       <p class="num">${esc(st.contactPhone)}</p><a href="tel:${esc(st.contactPhone.replace(/[^\d+]/g, ""))}">Call ${esc(st.contactName || "them")}</a></div>`
    : `<div class="support-card"><p>You can add someone you trust in Settings.</p></div>`;
  return `<div class="screen">
    <button class="back" data-act="supportBack">${I.back}Back</button>
    <h1>${S.supportReason === "task" ? "Thank you for telling me. You deserve support right now." : "You don't have to handle this alone."}</h1>
    <p class="muted">Someone can talk with you right now. It's free and private.</p>
    <div class="support-card"><span class="label">Call or text</span><p class="num">988</p><p class="small muted">Suicide &amp; Crisis Lifeline (US). Any time, day or night.</p></div>
    <div class="support-card"><span class="label">Text</span><p class="num">HOME to 741741</p><p class="small muted">Crisis Text Line (US).</p></div>
    ${contact}
    <div class="support-card"><p class="small">Outside the US? <a href="https://findahelpline.com" target="_blank" rel="noopener">findahelpline.com</a> lists free lines near you.</p>
      <p class="small muted">If you're in danger right now, call your local emergency number (911 in the US).</p></div>
    <p class="small muted">Trusted contact is sample data in this prototype.</p>
  </div>`;
};

Object.assign(ACT, {
  support() { S.supportReason = null; S.from = S.view; go("support"); },
  supportBack() { go(["gallery", "settings"].includes(S.from) ? S.from : "home"); },
});
