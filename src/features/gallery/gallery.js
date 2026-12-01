/* ---------- Gallery ----------
   The growing pixel artwork, placing pixels, the collection,
   and the "Start a new one" sheet. Picture data is in pictures.js; own-photo import is in photo.js. */

V.gallery = () => {
  const a = S.art, n = artN(a), total = n * n;
  const complete = a.placed.size >= total;
  const cells = [...Array(total).keys()].map(i => {
    const on = a.placed.has(i);
    return `<button class="px ${on ? "on" : ""} ${S.justPlaced.has(i) ? "pop" : ""}" data-act="px" data-i="${i}" ${on ? `style="background:${cellColor(a, i)}" aria-label="${esc(pixelNote(a, i))}"` : `aria-label="Empty spot"`}></button>`;
  }).join("");
  S.justPlaced = new Set();
  const status = complete
    ? `<div class="helps"><p class="big">It's finished. It's yours to keep.</p><p class="small muted">Start a new one whenever you like.</p></div>`
    : S.pixels > 0
      ? `<div class="px-count"><span class="dot"></span><span>${S.pixels} pixel${S.pixels === 1 ? "" : "s"} ready. Tap any soft square.</span></div>
         <button class="btn btn-earth" data-act="autoPlace">Place them for me</button>`
      : `<p class="muted small">Every small thing you do adds a little color here. It only ever grows.</p>`;
  const all = [S.art, ...S.collection];
  return topbar() + `<div class="screen">
    <div><span class="label">Growing now</span><h1>${esc(artName(a))}</h1></div>
    <div class="canvas-wrap"><div class="pixels" style="grid-template-columns:repeat(${n}, 1fr); gap:${n > 12 ? 2 : 3}px">${cells}</div></div>
    ${status}
    <section class="stack" style="gap:12px">
      <p class="label">Your collection</p>
      <div class="collection">${all.map((x, idx) => `<button class="thumb ${idx === 0 ? "current" : ""}" data-act="pick" data-idx="${idx}"><canvas width="${artN(x)}" height="${artN(x)}" data-thumb="${idx}"></canvas>${esc(artName(x))}<span>${idx === 0 ? "growing" : x.placed.size >= artN(x) ** 2 ? "finished" : "resting"}</span></button>`).join("")}</div>
      <button class="btn btn-soft" data-act="newArt">${I.plus.replace("<svg", '<svg width="20" height="20"')}Start a new one</button>
    </section>
  </div>`;
};

/* Paints the collection thumbnails after the gallery renders (called from render()). */
function drawThumbs() {
  const all = [S.art, ...S.collection];
  document.querySelectorAll("canvas[data-thumb]").forEach(c => {
    const a = all[+c.dataset.thumb], ctx = c.getContext("2d");
    const n = artN(a);
    ctx.clearRect(0, 0, n, n);
    a.placed.forEach(i => { ctx.fillStyle = cellColor(a, i); ctx.fillRect(i % n, Math.floor(i / n), 1, 1); });
  });
}

SHEETS.newArt = () => `<div class="sheet-bg" data-act="closeSheet"><div class="sheet" role="dialog" aria-label="Start a new artwork" style="max-height:92%; overflow-y:auto">
    <h2>Start a new one</h2><p class="small muted">Your current picture stays in your collection, just as it is.</p>
    <p class="label">Use your own photo</p>
    <div class="seg" style="grid-template-columns:repeat(2, 1fr)">
      <button aria-pressed="${S.photoN === 12}" data-act="photoSize" data-n="12">Quicker<br><span class="small muted">12 × 12</span></button>
      <button aria-pressed="${S.photoN === 16}" data-act="photoSize" data-n="16">More detail<br><span class="small muted">16 × 16</span></button>
    </div>
    <button class="btn btn-earth" data-act="pickPhoto">Choose a photo</button>
    <p class="photo-note">${I.leaf}<span>Your photo stays on this phone. It is never uploaded.</span></p>
    <p class="label">Or pick one of ours</p>
    <div class="stack">${Object.entries(PICTURES).map(([k, p]) => `<button class="btn btn-soft" data-act="startArt" data-k="${k}">${p.name}</button>`).join("")}</div>
    <button class="link" data-act="closeSheet">Not now</button></div></div>`;

/* What a placed pixel was for, e.g. "Put on shoes, Tuesday 4:10pm". */
function pixelNote(a, i) {
  const note = a.notes && a.notes[i];
  if (!note) return "This one was here from the start.";
  const d = new Date(note.at);
  const old = Date.now() - note.at > 6 * 864e5;
  const day = d.toLocaleDateString(undefined, old ? { month: "short", day: "numeric" } : { weekday: "long" });
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "").toLowerCase();
  return `${note.text}, ${day} ${time}`;
}

function placePixel(i, quiet) {
  const note = S.earned.shift(); // oldest earned pixel goes down first
  if (note) (S.art.notes ||= {})[i] = note;
  S.art.placed.add(i); S.pixels--; S.justPlaced.add(i);
  if (S.art.placed.size >= artN(S.art) ** 2) toast("Your picture is finished.");
  if (!quiet) render();
}

Object.assign(ACT, {
  px(e, el) {
    const i = +el.dataset.i;
    if (S.art.placed.has(i)) { toast(pixelNote(S.art, i)); return; }
    if (S.pixels <= 0) { toast("This spot is saved for a future pixel."); return; }
    placePixel(i);
  },
  autoPlace() {
    const n = artN(S.art), total = n * n;
    let k = S.pixels;
    while (k-- > 0) {
      const empty = [...Array(total).keys()].filter(i => !S.art.placed.has(i));
      if (!empty.length) break;
      const near = empty.filter(i => [i - n, i + n, i % n ? i - 1 : -1, i % n < n - 1 ? i + 1 : -1].some(j => S.art.placed.has(j)));
      const pool = near.length ? near : empty;
      placePixel(pool[Math.floor(Math.random() * pool.length)], true);
    }
    render();
  },
  pick(e, el) {
    const idx = +el.dataset.idx; if (!idx) return;
    const [chosen] = S.collection.splice(idx - 1, 1);
    S.collection.unshift(S.art); S.art = chosen; render();
  },
  newArt() { S.sheet = "newArt"; render(); },
  startArt(e, el) { S.collection.unshift(S.art); S.art = { key: el.dataset.k, placed: new Set() }; S.sheet = null; toast("A fresh canvas. No rush."); render(); },
});
