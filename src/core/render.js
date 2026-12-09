/* ---------- Render ----------
   Redraws the current screen (V[S.view]) plus any open sheet (SHEETS[S.sheet]). */
function sheetHTML() {
  const sheet = S.sheet && SHEETS[S.sheet];
  return sheet ? sheet() : "";
}

let lastView = null;
function render() {
  // Redrawing the same screen (tapping an option, opening a sheet) keeps its scroll position; go() resets it for a new screen.
  const prev = $app.querySelector(".screen");
  const keepScroll = S.view === lastView && prev ? prev.scrollTop : 0;
  $app.innerHTML = (V[S.view] || V.home)() + sheetHTML();
  lastView = S.view;
  const sc = $app.querySelector(".screen");
  if (sc && keepScroll) sc.scrollTop = keepScroll;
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
