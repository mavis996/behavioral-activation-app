/* ---------- Render ----------
   Redraws the current screen (V[S.view]) plus any open sheet (SHEETS[S.sheet]). */
function sheetHTML() {
  const sheet = S.sheet && SHEETS[S.sheet];
  return sheet ? sheet() : "";
}

function render() {
  $app.innerHTML = (V[S.view] || V.home)() + sheetHTML();
  const main = ["home", "gallery", "settings"].includes(S.view);
  $nav.hidden = !main;
  $nav.querySelector('[data-go="gallery"]').hidden = isLearning(); // the artwork is introduced after the first finished task
  $nav.querySelectorAll("button").forEach(b => b.dataset.go === S.view ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"));
  paintCanvases();
  if (S.editStep) { const e = document.getElementById("edit-" + S.editStep); if (e) { e.focus(); e.select(); } }
  if (S.view === "split" && S.draft) S.draft.steps.forEach(s => delete s.fresh);
  saveState();
}

Object.assign(ACT, {
  closeSheet() { S.sheet = null; render(); },
});
