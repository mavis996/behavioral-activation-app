/* ---------- Gallery ----------
   The growing pixel artwork, placing pixels, the collection,
   and the "Start a new one" sheet. Picture data is in pictures.js; own-photo import is in photo.js. */

V.gallery = () => {
  const a = S.art, n = artN(a), U = unitsPerSide(a);
  const complete = isFinished(a);
  // The picture is one canvas (placed cells only); one tappable square per pixel sits on top.
  const cells = [...Array(U * U).keys()].map(u => unitPlaced(a, u)
    ? `<button class="px on ${S.justPlaced.has(u) ? "pop" : ""}" data-act="px" data-u="${u}" aria-label="${esc(pixelNote(a, unitCells(a, u)[0]))}"></button>`
    : `<button class="px" data-act="px" data-u="${u}" aria-label="Empty spot"></button>`).join("");
  S.justPlaced = new Set();
  const status = complete
    ? `<div class="helps"><p class="big">It's finished. It's yours to keep.</p><p class="small muted">Start a new one whenever you like.</p></div>`
    : S.pixels > 0
      ? `<div class="px-count"><span class="dot"></span><span>${S.pixels} pixel${S.pixels === 1 ? "" : "s"} ready. Tap any soft square.</span></div>
         <button class="btn btn-earth" data-act="autoPlace">Place them for me</button>`
      : `<p class="muted small">Every small thing you do adds a little color here. It only ever grows.</p>`;
  const all = [S.art, ...S.collection];
  return topbar() + `<div class="screen">
    ${titleBlock(a)}
    <div class="canvas-wrap"><div class="art-board">
      <canvas class="art-canvas" width="${n}" height="${n}" data-art aria-hidden="true"></canvas>
      <div class="pixels" style="grid-template-columns:repeat(${U}, 1fr); gap:${U > 12 ? 2 : 3}px">${cells}</div>
    </div></div>
    ${status}
    <section class="stack" style="gap:12px">
      <p class="label">Your collection</p>
      <div class="collection">${all.map((x, idx) => `<button class="thumb ${idx === 0 ? "current" : ""}" data-act="pick" data-idx="${idx}"><canvas width="${artN(x)}" height="${artN(x)}" data-thumb="${idx}"></canvas>${esc(artName(x))}<span>${idx === 0 ? "growing" : isFinished(x) ? "finished" : "resting"}</span></button>`).join("")}</div>
      <button class="btn btn-soft" data-act="newArt">${I.plus.replace("<svg", '<svg width="20" height="20"')}Start a new one</button>
    </section>
  </div>`;
};

/* "Growing now" + the picture's name. A photo artwork can be renamed here. */
function titleBlock(a) {
  if (a.custom && S.renaming) return `<form id="renameForm" class="stack" style="gap:8px">
      <label class="field" for="renameIn">Name this picture
        <input id="renameIn" value="${esc(a.custom.name)}" maxlength="${NAME_MAX}" autocomplete="off">
      </label>
      <div class="row"><button class="btn btn-primary" type="submit" style="flex:1; min-height:50px">Save</button>
        <button class="btn btn-soft" type="button" data-act="renameCancel" style="flex:1; min-height:50px">Cancel</button></div>
    </form>`;
  return `<div class="row split" style="align-items:flex-end; flex-wrap:nowrap">
      <div style="min-width:0"><span class="label">Growing now</span><h1 style="overflow-wrap:anywhere">${esc(artName(a))}</h1>${artCredit(a) ? `<p class="small muted">${esc(artCredit(a))}</p>` : ""}</div>
      ${a.custom ? `<div class="art-actions"><button class="link" data-act="rename">Rename</button><button class="link" data-act="deleteArt">Delete</button></div>` : ""}
    </div>`;
}
document.addEventListener("submit", e => {
  if (e.target.id !== "renameForm") return;
  S.art.custom.name = cleanName(document.getElementById("renameIn").value);
  S.renaming = false; toast("Renamed."); render();
});

/* Pictures are drawn on small canvases (one canvas pixel per cell) and scaled up crisply.
   Screens add <canvas data-art>, <canvas data-thumb="i"> or, for a list of colors,
   paintable(colors, n); render() then calls paintCanvases(). */
const paintQueue = [];
function paintable(colors, n, cls) {
  paintQueue.push(colors);
  return `<canvas class="${cls}" width="${n}" height="${n}" data-paint="${paintQueue.length - 1}" aria-hidden="true"></canvas>`;
}
function paintCanvases() {
  const all = [S.art, ...S.collection];
  document.querySelectorAll("canvas[data-art], canvas[data-thumb]").forEach(c => {
    const a = c.hasAttribute("data-art") ? S.art : all[+c.dataset.thumb], n = artN(a), x = c.getContext("2d");
    x.clearRect(0, 0, n, n);
    a.placed.forEach(i => { x.fillStyle = cellColor(a, i); x.fillRect(i % n, Math.floor(i / n), 1, 1); });
  });
  // Full previews of the built-in paintings in the "Start a new one" sheet.
  document.querySelectorAll("canvas[data-preview]").forEach(c => {
    const colors = paintColors(c.dataset.preview), n = c.width, x = c.getContext("2d");
    colors.forEach((col, i) => { x.fillStyle = col; x.fillRect(i % n, Math.floor(i / n), 1, 1); });
  });
  document.querySelectorAll("canvas[data-paint]").forEach(c => {
    const colors = paintQueue[+c.dataset.paint], n = c.width, x = c.getContext("2d");
    if (colors) colors.forEach((col, i) => { x.fillStyle = col; x.fillRect(i % n, Math.floor(i / n), 1, 1); });
  });
  paintQueue.length = 0;
}

/* Only uploaded photos can be deleted. Pixels already placed on it come back, ready for another picture. */
const placedUnits = a => [...Array(unitsPerSide(a) ** 2).keys()].filter(u => unitPlaced(a, u));
SHEETS.deleteArt = () => {
  const a = S.art, back = placedUnits(a).length;
  return `<div class="sheet-bg" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="Delete this picture">
    <h2>Delete this picture?</h2>
    <p class="muted">“${esc(artName(a))}” will be removed from this phone. This can't be undone.</p>
    ${back ? `<div class="px-count"><span class="dot"></span><span>The ${back} pixel${back === 1 ? "" : "s"} you placed come back to you, ready for another picture.</span></div>` : ""}
    <button class="btn btn-earth" data-act="confirmDelete">Delete picture</button>
    <button class="btn btn-soft" data-act="closeSheet">Keep it</button>
  </div></div>`;
};

SHEETS.newArt = () => `<div class="sheet-bg" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="Start a new artwork" style="max-height:92%; overflow-y:auto">
    <h2>Start a new one</h2><p class="small muted">Your current picture stays in your collection, just as it is.</p>
    <p class="label">Use your own photo</p>
    <button class="btn btn-earth" data-act="pickPhoto">Choose a photo</button>
    <p class="photo-note">${I.leaf}<span>You'll see a preview first. Your photo stays on this phone${AI_URL ? " unless you choose an AI version" : ""}.</span></p>
    <p class="label">Or pick one of ours</p>
    <div class="art-picks">${Object.entries(PAINTINGS).map(([k, p]) => `<button class="art-pick" data-act="startArt" data-k="${k}"><canvas width="${p.n}" height="${p.n}" data-preview="${k}" aria-hidden="true"></canvas><span><b>${esc(p.name)}</b><span class="small muted">${esc(p.credit)}</span></span></button>`).join("")}</div>
    <button class="link" data-act="closeSheet">Not now</button></div></div>`;

/* What a placed pixel was for, e.g. "Put on shoes, Tuesday 4:10pm". */
function pixelNote(a, i) {
  const note = a.notes && a.notes[i];
  if (!note) return "This one was here from the start.";
  const d = new Date(note.at);
  const old = Date.now() - note.at > 6 * 864e5;
  const day = d.toLocaleDateString(undefined, old ? { month: "short", day: "numeric" } : { weekday: "long" });
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "").toLowerCase();
  const pair = note.task && moodFor(note.task);
  const change = pair ? `. ${pair.title}: ${MOOD_LABELS[pair.before]} before, ${MOOD_LABELS[pair.after]} after` : "";
  return `${note.text}, ${day} ${time}${change}`;
}

/* Place one pixel: a block of cells. Its note is kept on the block's first cell. */
function placePixel(u, quiet) {
  const cells = unitCells(S.art, u);
  const note = S.earned.shift(); // oldest earned pixel goes down first
  if (note) (S.art.notes ||= {})[cells[0]] = note;
  cells.forEach(i => S.art.placed.add(i)); S.pixels--; S.justPlaced.add(u);
  if (isFinished(S.art)) toast("Your picture is finished.");
  if (!quiet) render();
}

Object.assign(ACT, {
  px(e, el) {
    const u = +el.dataset.u;
    if (unitPlaced(S.art, u)) { toast(pixelNote(S.art, unitCells(S.art, u)[0])); return; }
    if (S.pixels <= 0) { toast("This spot is saved for a future pixel."); return; }
    placePixel(u);
  },
  autoPlace() {
    const a = S.art, U = unitsPerSide(a), has = u => u >= 0 && u < U * U && unitPlaced(a, u);
    let k = S.pixels;
    while (k-- > 0) {
      const empty = [...Array(U * U).keys()].filter(u => !unitPlaced(a, u));
      if (!empty.length) break;
      const near = empty.filter(u => [u - U, u + U, u % U ? u - 1 : -1, u % U < U - 1 ? u + 1 : -1].some(has));
      const pool = near.length ? near : empty;
      placePixel(pool[Math.floor(Math.random() * pool.length)], true);
    }
    render();
  },
  rename() { S.renaming = true; render(); const i = document.getElementById("renameIn"); if (i) { i.focus(); i.select(); } },
  renameCancel() { S.renaming = false; render(); },
  deleteArt() { if (S.art.custom) { S.sheet = "deleteArt"; render(); } },
  confirmDelete() {
    const a = S.art;
    if (!a.custom) return;
    // Give back every placed pixel, with what it was for, ahead of newer ones.
    const back = placedUnits(a).map(u => (a.notes && a.notes[unitCells(a, u)[0]]) || { text: "A pixel you placed before", at: Date.now() });
    S.earned.unshift(...back.sort((x, y) => x.at - y.at));
    S.pixels += back.length;
    S.art = S.collection.shift() || { key: "garden", v: 2, placed: new Set() };
    S.sheet = null; S.renaming = false;
    toast(back.length ? `Deleted. Your ${back.length} pixel${back.length === 1 ? " is" : "s are"} ready to use.` : "Deleted.");
    render();
  },
  pick(e, el) {
    S.renaming = false;
    const idx = +el.dataset.idx; if (!idx) return;
    const [chosen] = S.collection.splice(idx - 1, 1);
    S.collection.unshift(S.art); S.art = chosen; render();
  },
  newArt() { S.sheet = "newArt"; render(); },
  startArt(e, el) { S.collection.unshift(S.art); S.art = { key: el.dataset.k, v: 2, placed: new Set() }; S.sheet = null; toast("A fresh canvas. No rush."); render(); },
});
