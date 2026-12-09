/* ---------- Events and start-up ----------
   One set of page-wide listeners:
     data-go="view"   → go(view)
     data-act="name"  → ACT.name(event, element) */
document.addEventListener("click", e => {
  const el = e.target.closest("[data-act],[data-go]");
  if (!el) return;
  if (el.dataset.act === "closeSheet" && el.classList.contains("sheet-bg") && e.target !== el) return;
  if (el.dataset.go) { if (el.dataset.go === "voice") startListening(); go(el.dataset.go); return; }
  const fn = ACT[el.dataset.act]; if (fn) fn(e, el);
});
document.addEventListener("submit", e => {
  e.preventDefault();
  if (e.target.id === "addForm") startDraft(document.getElementById("taskIn").value);
  if (e.target.id === "askForm") answerAsk(document.getElementById("askIn").value);
  if (e.target.id === "bigForm") answerBig();
});
document.addEventListener("keydown", e => {
  if (e.target.matches("[data-edit]") && e.key === "Enter") { e.preventDefault(); commitEdit(); }
  if (e.key === "Escape" && S.sheet) { S.sheet = null; render(); }
});
document.getElementById("photoIn").addEventListener("change", e => { loadPhoto(e.target.files[0], S.photoN); e.target.value = ""; });
document.addEventListener("input", e => {
  const k = e.target.dataset.set; if (k) S.settings[k] = e.target.value;
  if (e.target.id === "bigIn" && S.draft?.big) S.draft.big.note = e.target.value;
});

// Everyone starts on the opening screen. Its daily pixels start once they have
// finished their first task (before that there is no artwork yet).
if (!isLearning()) giveOpenGift();
S.view = "opening";
render();
