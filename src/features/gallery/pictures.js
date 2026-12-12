/* ---------- Pixel artworks ----------
   Built-in pictures are drawn with simple shapes on a 32 × 32 grid (1 unit = 1 cell),
   then each cell gets one flat color. Artworks fill in one "pixel" at a time, and one pixel
   is a 2 × 2 block of cells, so a 32 × 32 picture fills in over 256 pixels.
   An artwork is
     { key: "garden", v: 2, placed: Set of cell indexes, notes }              a built-in picture
     { key: "custom", custom: { name, n, colors, block }, placed, notes }     a photo
   Photos saved before blocks existed have no block (1 cell per pixel).
   Built-ins saved before v: 2 were 12 × 12; storage.js upgrades them with upgradeArt(). */
const PIC_N = 32, BLOCK = 2;

const posterize = v => Math.min(255, Math.round(v / 12) * 12); // light posterize for a pixel-art feel
const hex2 = v => posterize(v).toString(16).padStart(2, "0");
const rgb = (d, i) => `#${hex2(d[i])}${hex2(d[i + 1])}${hex2(d[i + 2])}`;

/* One flat color per cell. d is the image data of an (n·k) × (n·k) picture; each cell takes the
   most common color among its k × k samples. inset skips the cell's outer ring of samples,
   which helps with soft edges in AI pictures. */
function modeGrid(d, n, k, inset = 0) {
  const size = n * k, colors = [];
  for (let cy = 0; cy < n; cy++) for (let cx = 0; cx < n; cx++) {
    const count = new Map(); let best = "#ffffff", top = 0;
    for (let y = cy * k + inset; y < cy * k + k - inset; y++) for (let x = cx * k + inset; x < cx * k + k - inset; x++) {
      const key = rgb(d, (y * size + x) * 4), c = (count.get(key) || 0) + 1;
      count.set(key, c);
      if (c > top) { top = c; best = key; }
    }
    colors.push(best);
  }
  return colors;
}

/* Small drawing helpers, in grid units. */
const rect = (x, color, ...r) => { x.fillStyle = color; x.fillRect(...r); };
const fillPath = (x, color, path) => { x.fillStyle = color; x.beginPath(); path(); x.fill(); };
const circle = (x, color, cx, cy, r) => fillPath(x, color, () => x.arc(cx, cy, r, 0, Math.PI * 2));
const oval = (x, color, cx, cy, rx, ry, rot = 0) => fillPath(x, color, () => x.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2));
const poly = (x, color, pts) => fillPath(x, color, () => pts.forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py)));
const flower = (x, petal, middle, cx, cy) => {
  [[0, -1.7], [1.7, 0], [0, 1.7], [-1.7, 0]].forEach(([dx, dy]) => circle(x, petal, cx + dx, cy + dy, 1.5));
  circle(x, middle, cx, cy, 1.2);
};
const bird = (x, bx, by) => { rect(x, "#5b6157", bx, by, 1, 1); rect(x, "#5b6157", bx + 1, by + 1, 1, 1); rect(x, "#5b6157", bx + 2, by, 1, 1); };

const PICTURES = {
  garden: { name: "Little garden", draw(x) {
    rect(x, "#bcd7d2", 0, 0, 32, 32);                                    // sky
    circle(x, "#e8c46e", 25.5, 6.5, 3.5);                                // sun
    oval(x, "#f6f2e8", 7, 6.5, 4.5, 1.6); oval(x, "#f6f2e8", 9.5, 5.2, 2.8, 1.8); // cloud
    rect(x, "#7ea56b", 0, 22, 32, 10);                                   // grass
    [1, 9, 21, 29].forEach(gx => rect(x, "#5f8a5a", gx, 21, 1, 1));      // tufts
    rect(x, "#9b7653", 0, 28, 32, 4);                                    // soil
    [[3, 29], [11, 30], [19, 29], [27, 30]].forEach(([px, py]) => rect(x, "#b8946d", px, py, 2, 1));
    rect(x, "#5f8a5a", 6, 13, 1, 9); rect(x, "#5f8a5a", 16, 10, 1, 12); rect(x, "#5f8a5a", 25, 15, 1, 7); // stems
    oval(x, "#5f8a5a", 8.5, 18, 2, 1, -0.5); oval(x, "#5f8a5a", 14, 16, 2, 1, 0.5);
    oval(x, "#5f8a5a", 18.5, 18.5, 2, 1, -0.5); oval(x, "#5f8a5a", 23, 19, 2, 1, 0.5); // leaves
    flower(x, "#d99a8b", "#ecd27d", 6.5, 11.5);
    flower(x, "#ecd27d", "#9b7653", 16.5, 8.5);
    flower(x, "#b9a3c9", "#ecd27d", 25.5, 13.5);
  } },
  hills: { name: "Quiet hills", draw(x) {
    rect(x, "#bcd7d2", 0, 0, 32, 32);                                    // sky
    rect(x, "#d4e3d6", 0, 13, 32, 8);                                    // haze near the horizon
    circle(x, "#e8c46e", 22, 9, 4.5);                                    // sun
    bird(x, 6, 6); bird(x, 11, 8);
    oval(x, "#a9c69a", 6, 25, 18, 9);                                    // far hill
    oval(x, "#93b47d", 28, 25, 15, 8);                                   // middle hill
    rect(x, "#8a6a4d", 5, 13, 1, 4); circle(x, "#5f8a5a", 5.5, 12, 3);   // tree
    rect(x, "#8a6a4d", 26, 16, 1, 2); circle(x, "#6f9a62", 26.5, 15, 2); // small tree
    oval(x, "#5f8a5a", 14, 34, 22, 9);                                   // near hill
    poly(x, "#e0cfa6", [[13, 32], [20, 32], [18.6, 26], [17.6, 26]]);    // path
  } },
  cat: { name: "Sleepy cat", draw(x) {
    rect(x, "#f1e5cc", 0, 0, 32, 32);                                    // wall
    rect(x, "#e6d6b8", 0, 24, 32, 8);                                    // floor
    oval(x, "#a9c3d6", 17, 25.5, 14, 4.5);                               // cushion
    oval(x, "#d6975a", 18, 20.5, 10, 5.5);                               // body
    x.lineCap = "round"; x.strokeStyle = "#d6975a"; x.lineWidth = 2.4;  // tail around the front
    x.beginPath(); x.arc(17, 20, 9, 0.15 * Math.PI, 0.75 * Math.PI); x.stroke();
    circle(x, "#b8743d", 10.6, 26.4, 1.2);                               // tail tip
    rect(x, "#b8743d", 17, 15, 1, 3); rect(x, "#b8743d", 20, 15, 1, 3); rect(x, "#b8743d", 23, 16, 1, 3); // stripes
    poly(x, "#d6975a", [[5, 15], [5.5, 10], [9, 13]]); poly(x, "#d6975a", [[9.5, 13], [13, 10], [13.5, 15]]); // ears
    poly(x, "#e3a99b", [[6, 14], [6.3, 11.5], [8, 13]]); poly(x, "#e3a99b", [[10.5, 13], [12.3, 11.5], [12.5, 14]]);
    circle(x, "#d6975a", 9.5, 17.5, 5);                                  // head
    oval(x, "#f8f2e6", 12, 21.5, 2.6, 2);                                // chest
    rect(x, "#3f3730", 6, 17, 2, 1); rect(x, "#3f3730", 11, 17, 2, 1);   // closed eyes
    rect(x, "#d08b84", 9, 19, 1, 1);                                     // nose
    rect(x, "#7d8a99", 15, 6, 3, 1); rect(x, "#7d8a99", 16, 7, 1, 1); rect(x, "#7d8a99", 15, 8, 3, 1);   // z
    rect(x, "#7d8a99", 20, 2, 3, 1); rect(x, "#7d8a99", 21, 3, 1, 1); rect(x, "#7d8a99", 20, 4, 3, 1);   // z
  } },
};

/* Draw a built-in picture 4× bigger, then take one flat color per cell. Worked out once per picture. */
const picCache = {};
function picColors(key) {
  if (!picCache[key]) {
    const k = 4, c = document.createElement("canvas"); c.width = c.height = PIC_N * k;
    const x = c.getContext("2d"); x.scale(k, k);
    PICTURES[key].draw(x);
    picCache[key] = modeGrid(x.getImageData(0, 0, c.width, c.height).data, PIC_N, k);
  }
  return picCache[key];
}

/* The built-in pictures offered today are the paintings (features/gallery/paintings.js, 64 × 64,
   4 × 4 blocks). The drawn PICTURES above stay so artworks saved earlier keep working. */
const paintCache = {};
function paintColors(key) {
  if (!paintCache[key]) { const p = PAINTINGS[key]; paintCache[key] = [...p.cells].map(c => p.palette[PAINT_ALPHABET.indexOf(c)]); }
  return paintCache[key];
}
const artN = a => a.custom ? a.custom.n : PAINTINGS[a.key] ? PAINTINGS[a.key].n : PIC_N;
const artBlock = a => a.custom ? (a.custom.block || 1) : PAINTINGS[a.key] ? PAINTINGS[a.key].block : BLOCK;
const artName = a => a.custom ? a.custom.name : (PAINTINGS[a.key] || PICTURES[a.key]).name;
const artCredit = a => !a.custom && PAINTINGS[a.key] ? PAINTINGS[a.key].credit : "";
const cellColor = (a, i) => a.custom ? a.custom.colors[i] : PAINTINGS[a.key] ? paintColors(a.key)[i] : picColors(a.key)[i];

/* Pixels ("units") are artBlock × artBlock blocks of cells, numbered row by row. */
const unitsPerSide = a => artN(a) / artBlock(a);
function unitCells(a, u) {
  const n = artN(a), k = artBlock(a), U = n / k, ux = u % U, uy = Math.floor(u / U), out = [];
  for (let y = 0; y < k; y++) for (let x = 0; x < k; x++) out.push((uy * k + y) * n + ux * k + x);
  return out;
}
const unitPlaced = (a, u) => a.placed.has(unitCells(a, u)[0]);
const isFinished = a => a.placed.size >= artN(a) ** 2;

/* Built-ins saved before v: 2 were 12 × 12. Keep the same parts showing on the new 32 × 32 picture,
   and keep what each pixel was for. */
function upgradeArt(a) {
  if (a.custom || a.v === 2) return a;
  const out = { key: a.key, v: 2, placed: new Set(), notes: {} }, U = PIC_N / BLOCK;
  for (let u = 0; u < U * U; u++) {
    const cx = (u % U) * BLOCK + 1, cy = Math.floor(u / U) * BLOCK + 1; // middle of the block
    const old = Math.floor(cy * 12 / PIC_N) * 12 + Math.floor(cx * 12 / PIC_N);
    if (!a.placed.has(old)) continue;
    const cells = unitCells(out, u);
    cells.forEach(i => out.placed.add(i));
    if (a.notes && a.notes[old]) out.notes[cells[0]] = a.notes[old];
  }
  return out;
}
