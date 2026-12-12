/* ---------- State ----------
   Everything the app knows lives in S. These are the starting values;
   core/storage.js then loads anything saved on this device on top.
   Loaded after the feature files because it uses the gallery helpers (unitCells, unitsPerSide). */
const S = {
  view: "home", opens: 0, openIdx: Math.floor(Math.random() * 6), openGift: 0, giftDay: null,
  tasks: [], // today's suggestion is added by refreshSuggestion() (features/home/suggest.js)
  doneLog: [], moods: [], finished: [], pixels: 0, earned: [],
  art: { key: "lilies", v: 2, placed: new Set() },
  collection: [{ key: "almond", v: 2, placed: new Set([...Array(64 * 64).keys()]) }],
  settings: { basics: ["water", "food", "break", "face"], notif: true, times: ["Midday"], tone: "Gentle", tracking: false, contactName: "Sam", contactPhone: "(555) 012-3456" },
  careDone: {}, photoN: 48, photo: null, renaming: false, draft: null, openStep: null, editStep: null, last: null, afterStage: "mood", mood: null, sheet: null, voiceText: "", thinking: false,
  careAsk: null, startTask: null, startPick: null, moodWords: [], tips: { start: false, care: false }, suggest: { offDay: null, skipDay: null, skip: 0 }, plan: {}, planFrom: null, supportReason: null, justPlaced: new Set(), from: "home",
};
// Seed the current artwork from the bottom up so it already looks alive: the lily pond's bottom rows.
{
  const U = unitsPerSide(S.art);
  for (let u = (U - 4) * U; u < U * U; u++) unitCells(S.art, u).forEach(i => S.art.placed.add(i));
}
