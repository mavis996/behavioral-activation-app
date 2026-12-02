/* ---------- State ----------
   Everything the app knows lives in S. These are the starting values;
   core/storage.js then loads anything saved on this device on top.
   Loaded after the feature files because it uses splitTask() from them. */
const S = {
  view: "opening", opens: 0, openIdx: Math.floor(Math.random() * 6), openGift: 0, giftDay: null,
  tasks: [{ id: uid++, title: "Drink some water", suggested: true, steps: splitTask("water"), history: [] }],
  doneLog: [], moods: [], pixels: 0, earned: [],
  art: { key: "garden", placed: new Set() },
  collection: [{ key: "hills", placed: new Set([...Array(144).keys()]) }],
  settings: { basics: ["water", "food", "break", "face"], notif: true, times: ["Midday"], tone: "Gentle", tracking: false, contactName: "Sam", contactPhone: "(555) 012-3456" },
  careDone: {}, photoN: 12, photo: null, renaming: false, draft: null, openStep: null, editStep: null, last: null, afterStage: "mood", mood: null, sheet: null, voiceText: "", thinking: false,
  supportReason: null, justPlaced: new Set(), from: "home",
};
// Seed the current artwork from the ground up so it already looks alive.
for (let i = 96; i < 144; i++) S.art.placed.add(i);
[30, 31, 62, 69, 74, 75, 80, 81, 84, 91].forEach(i => S.art.placed.add(i));
