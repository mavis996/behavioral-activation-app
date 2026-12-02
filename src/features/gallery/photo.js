/* ---------- Own photo → pixel artwork ----------
   Choose a photo → preview screen (V.photoPreview) → "Start this picture".
   The simple version is made right here in the browser. If the AI function is set up,
   "Try an AI version" sends a small square copy of the photo to it (Gemini redraws it as
   pixel art) and the person picks the version they like. Nothing is sent unless they tap it.
   Only the final grid of colors is kept; the photo is dropped once they leave the preview.
   The hidden <input id="photoIn"> in index.html is wired to loadPhoto() in core/main.js. */

const posterize = v => Math.min(255, Math.round(v / 12) * 12); // light posterize for a pixel-art feel
const rgb = (d, i) => `rgb(${posterize(d[i])},${posterize(d[i + 1])},${posterize(d[i + 2])})`;

/* Square crop from the middle of an image, drawn onto a size × size canvas (white behind transparency). */
function squareCanvas(img, size, smooth = true) {
  const w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, side = Math.min(w, h);
  const c = document.createElement("canvas"); c.width = c.height = size;
  const x = c.getContext("2d");
  x.imageSmoothingEnabled = smooth; x.imageSmoothingQuality = "high";
  x.fillStyle = "#ffffff"; x.fillRect(0, 0, size, size);
  x.drawImage(img, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size);
  return c;
}

/* Simple version: shrink in two steps so each cell is the soft average of its area. */
function averageGrid(img, n) {
  const out = document.createElement("canvas"); out.width = out.height = n;
  const o = out.getContext("2d"); o.imageSmoothingQuality = "high";
  o.drawImage(squareCanvas(img, n * 8), 0, 0, n, n);
  const d = o.getImageData(0, 0, n, n).data, colors = [];
  for (let i = 0; i < d.length; i += 4) colors.push(rgb(d, i));
  return colors;
}

/* AI version: the AI already drew flat pixel art, so each cell takes its most common color
   (ignoring the cell's edges) instead of an average. That keeps edges crisp. */
function commonGrid(img, n) {
  const k = 8, size = n * k;
  const d = squareCanvas(img, size, false).getContext("2d").getImageData(0, 0, size, size).data;
  const colors = [];
  for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
    const count = new Map(); let best = "rgb(255,255,255)", top = 0;
    for (let y = cy * k + 1; y < cy * k + k - 1; y++) for (let x = cx * k + 1; x < cx * k + k - 1; x++) {
      const key = rgb(d, (y * size + x) * 4), c = (count.get(key) || 0) + 1;
      count.set(key, c);
      if (c > top) { top = c; best = key; }
    }
    colors.push(best);
  }
  return colors;
}

/* The grid for one version ("local" or "ai") at one size, worked out once and remembered. */
function photoGrid(p, kind, n) {
  const key = kind + n;
  if (!p.grids[key]) p.grids[key] = kind === "ai" ? commonGrid(p.aiImg, n) : averageGrid(p.img, n);
  return p.grids[key];
}

/* Names for photo artworks: trimmed, short, "Your photo" when left empty. */
const NAME_MAX = 30;
const cleanName = v => (v || "").trim().replace(/\s+/g, " ").slice(0, NAME_MAX) || "Your photo";

/* Keep what they type in the name box, so switching size or version doesn't lose it. */
document.addEventListener("input", e => { if (e.target.id === "photoName" && S.photo) S.photo.name = e.target.value; });

const openImage = src => new Promise((ok, no) => { const img = new Image(); img.onload = () => ok(img); img.onerror = no; img.src = src; });

function loadPhoto(file) {
  const fail = () => toast("That file didn't open as a photo. Try a JPG or PNG.");
  if (!file || !/^image\//.test(file.type)) { fail(); return; }
  const fr = new FileReader();
  fr.onerror = fail;
  fr.onload = () => openImage(fr.result).then(img => {
    // ai: "off" (no AI set up), "none" (not asked), "loading", "ready" or "failed"
    S.photo = { img, n: S.photoN, grids: {}, ai: AI_URL ? "none" : "off", pick: "local" };
    S.sheet = null;
    go("photoPreview");
  }, fail);
  fr.readAsDataURL(file);
}

/* Only runs when they tap "Try an AI version". Sends a 768 × 768 square copy, which also drops
   the photo's hidden details such as where it was taken. */
async function makeAIVersion() {
  const p = S.photo;
  if (!p || p.ai === "loading") return;
  p.ai = "loading"; render();
  const image = squareCanvas(p.img, 768).toDataURL("image/jpeg", 0.85).split(",")[1];
  const r = await askAI({ mode: "pixel", image, mime: "image/jpeg" }, 60000);
  if (S.photo !== p) return; // they left the preview meanwhile
  try {
    if (!r?.image) throw new Error("No picture");
    p.aiImg = await openImage(`data:${r.mime || "image/png"};base64,${r.image}`);
    photoGrid(p, "ai", p.n);
    p.ai = "ready"; p.pick = "ai";
  } catch { p.ai = "failed"; }
  if (S.photo === p && S.view === "photoPreview") render();
}

const previewGrid = (colors, n) =>
  `<div class="pv-grid" style="grid-template-columns:repeat(${n}, 1fr); gap:${n > 12 ? 2 : 3}px">${colors.map(c => `<span style="background:${c}"></span>`).join("")}</div>`;

V.photoPreview = () => {
  const p = S.photo;
  if (!p) return `<div class="screen center"><button class="btn btn-soft" data-go="gallery">Back to the gallery</button></div>`;
  const n = p.n;
  const option = (kind, label) => `<button class="pv-option" data-act="photoPick" data-k="${kind}" aria-pressed="${p.pick === kind}">${previewGrid(photoGrid(p, kind, n), n)}<span>${label}</span></button>`;
  const pictures = p.ai === "ready"
    ? `<div class="pv-pair">${option("local", "Simple")}${option("ai", "AI version")}</div>
       <p class="small muted" style="text-align:center">Tap the one you like.</p>`
    : `<div class="canvas-wrap">${previewGrid(photoGrid(p, "local", n), n)}</div>`;
  const ai = {
    off: "", ready: "",
    none: `<div class="stack" style="gap:8px">
        <button class="btn btn-soft" data-act="photoAI">${I.spark.replace("<svg", '<svg width="20" height="20" style="color:var(--clay)"')}Try an AI version</button>
        <p class="photo-note">${I.spark}<span>This sends your photo to Google's Gemini, which redraws it as pixel art. Google may keep it.</span></p>
      </div>`,
    loading: `<div class="stack" style="gap:8px" role="status"><div class="thinking"><div></div></div>
        <p class="small muted">Making an AI version. This can take up to a minute.</p></div>`,
    failed: `<div class="stack" style="gap:4px"><p class="small muted">The AI version didn't work this time. The simple one is ready to use.</p>
        <button class="link" data-act="photoAI">Try the AI version again</button></div>`,
  }[p.ai];
  return `<div class="screen">
    <button class="back" data-act="photoCancel">${I.back}Back</button>
    <div><span class="label">Preview</span><h1>Here's your picture</h1></div>
    ${pictures}
    <div class="seg" style="grid-template-columns:repeat(2, 1fr)">
      <button aria-pressed="${n === 12}" data-act="photoSize" data-n="12">Quicker<br><span class="small muted">12 × 12</span></button>
      <button aria-pressed="${n === 16}" data-act="photoSize" data-n="16">More detail<br><span class="small muted">16 × 16</span></button>
    </div>
    ${ai}
    <label class="field" for="photoName">Name it, if you like
      <input id="photoName" value="${esc(p.name || "")}" placeholder="Your photo" maxlength="${NAME_MAX}" autocomplete="off">
    </label>
    <button class="btn btn-primary" data-act="photoStart">Start this picture</button>
    <button class="link" data-act="pickPhoto">Choose another photo</button>
  </div>`;
};

Object.assign(ACT, {
  pickPhoto() { document.getElementById("photoIn").click(); },
  photoSize(e, el) { S.photoN = +el.dataset.n; if (S.photo) { S.photo.n = S.photoN; render(); } },
  photoPick(e, el) { S.photo.pick = el.dataset.k; render(); },
  photoAI() { makeAIVersion(); },
  photoCancel() { S.photo = null; go("gallery"); },
  photoStart() {
    const p = S.photo, n = p.n, kind = p.ai === "ready" ? p.pick : "local";
    S.collection.unshift(S.art);
    S.art = { key: "custom", custom: { name: cleanName(p.name), n, colors: photoGrid(p, kind, n) }, placed: new Set() };
    S.photo = null;
    toast("Your picture is ready. It fills in as you go.");
    go("gallery");
  },
});
