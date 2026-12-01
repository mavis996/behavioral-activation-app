/* ---------- Own photo → pixel artwork ----------
   Turns a chosen photo into a 12×12 or 16×16 pixel picture, entirely in the browser.
   The hidden <input id="photoIn"> in index.html is wired to loadPhoto() in core/main.js. */

function loadPhoto(file, n) {
  const fail = () => toast("That file didn't open as a photo. Try a JPG or PNG.");
  if (!file || !/^image\//.test(file.type)) { fail(); return; }
  const fr = new FileReader();
  fr.onerror = fail;
  fr.onload = () => {
    const img = new Image();
    img.onerror = fail;
    img.onload = () => {
      // Center-crop to a square, shrink in two steps so each pixel is a soft average of its area.
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const mid = document.createElement("canvas"); mid.width = mid.height = n * 8;
      const m = mid.getContext("2d");
      m.fillStyle = "#ffffff"; m.fillRect(0, 0, mid.width, mid.height);
      m.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, mid.width, mid.height);
      const out = document.createElement("canvas"); out.width = out.height = n;
      const o = out.getContext("2d"); o.imageSmoothingQuality = "high";
      o.drawImage(mid, 0, 0, n, n);
      const d = o.getImageData(0, 0, n, n).data, colors = [];
      const q = v => Math.min(255, Math.round(v / 12) * 12); // light posterize for a pixel-art feel
      for (let i = 0; i < d.length; i += 4) colors.push(`rgb(${q(d[i])},${q(d[i + 1])},${q(d[i + 2])})`);
      S.collection.unshift(S.art);
      S.art = { key: "custom", custom: { name: "Your photo", n, colors }, placed: new Set() };
      S.sheet = null;
      toast("Your photo is ready. It fills in as you go.");
      render();
    };
    img.src = fr.result;
  };
  fr.readAsDataURL(file);
}

Object.assign(ACT, {
  photoSize(e, el) { S.photoN = +el.dataset.n; document.querySelectorAll('[data-act="photoSize"]').forEach(b => b.setAttribute("aria-pressed", b === el)); },
  pickPhoto() { document.getElementById("photoIn").click(); },
});
