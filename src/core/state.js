/* ---------- State ----------
   Everything the app knows lives in S. These are the starting values;
   core/storage.js then loads anything saved on this device on top.
   Loaded after the feature files because it uses the gallery helpers (PIC_N, unitCells). */
const S = {
  view: "home", opens: 0, openIdx: Math.floor(Math.random() * 6), openGift: 0, giftDay: null,
  tasks: [], // today's suggestion is added by refreshSuggestion() (features/home/suggest.js)
  doneLog: [], moods: [], finished: [], pixels: 0, earned: [],
  art: { key: "garden", v: 2, placed: new Set() },
  collection: [{ key: "hills", v: 2, placed: new Set([...Array(PIC_N * PIC_N).keys()]) }],
  settings: { basics: ["water", "food", "break", "face"], notif: true, times: ["Midday"], tone: "Gentle", tracking: false, contactName: "Sam", contactPhone: "(555) 012-3456" },
  careDone: {}, photoN: 48, photo: null, renaming: false, draft: null, openStep: null, editStep: null, last: null, afterStage: "mood", mood: null, sheet: null, voiceText: "", thinking: false,
  careAsk: null, startTask: null, startPick: null, moodWords: [], tips: { start: false, care: false }, suggest: { offDay: null, skipDay: null, skip: 0 }, plan: {}, planFrom: null, supportReason: null, justPlaced: new Set(), from: "home",
};
// Seed the current artwork from the ground up so it already looks alive:
// the grass and soil, plus the middle of each flower and a bit of sun.
{
  const U = PIC_N / BLOCK, seed = [];
  for (let u = 11 * U; u < U * U; u++) seed.push(u);
  [[6, 11], [16, 8], [25, 13], [6, 15], [16, 14], [25, 17], [24, 6], [26, 6]].forEach(([cx, cy]) => seed.push(Math.floor(cy / BLOCK) * U + Math.floor(cx / BLOCK)));
  seed.forEach(u => unitCells(S.art, u).forEach(i => S.art.placed.add(i)));
}
