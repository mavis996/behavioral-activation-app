/* ---------- Today's suggestion ----------
   One suggested task on Home.
   - Starter ("A gentle suggestion"): a short rotating list. It skips anything that matches a
     "Taking care of you" tile that's switched on, and anything they already have on their list.
   - Personal ("Something that helped you before"): only when Learning is on, and only once there
     are at least MIN_PAIRS finished tasks with a before and after mood. It picks from the tasks that
     lifted their mood most, never one that was followed by feeling worse, and says why.
     It reuses the steps they actually did. Worked out on this phone; nothing is sent anywhere.
   A new suggestion is picked each day. One they've started stays until it's done. */

const STARTERS = [
  { title: "Tidy one small spot" },
  { title: "Go for a short walk", care: "air" },
  { title: "Reply to one message" },
  { title: "Drink some water", care: "water" },
  { title: "Eat something small", care: "food" },
  { title: "Brush your teeth", care: "teeth" },
];
const MIN_PAIRS = 3;
const dayNum = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const sameTitle = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

/* Up to 3 tasks that helped, best first. */
function personalPicks() {
  if (!S.settings.tracking) return [];
  const pairs = S.finished.filter(f => f.before != null && f.after != null);
  if (pairs.length < MIN_PAIRS) return [];
  const groups = new Map();
  pairs.forEach(f => {
    const k = f.title.trim().toLowerCase();
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(f);
  });
  return [...groups.values()]
    .filter(g => g.every(f => f.after >= f.before) && g.some(f => f.after > f.before))
    .map(g => ({ g, lift: g.reduce((s, f) => s + f.after - f.before, 0) / g.length, last: g[g.length - 1] }))
    .sort((a, b) => b.lift - a.lift || b.g.length - a.g.length)
    .slice(0, 3)
    .map(({ last }) => ({
      title: last.title, steps: last.steps,
      why: `Last time you went from ${MOOD_LABELS[last.before]} to ${MOOD_LABELS[last.after]} after this.`,
    }));
}

function pickSuggestion() {
  const own = S.tasks.filter(t => !t.suggested && t.steps.some(s => !s.done));
  const free = c => !own.some(t => sameTitle(t.title, c.title));
  const personal = personalPicks().filter(free);
  const list = personal.length ? personal
    : STARTERS.filter(c => !(c.care && S.settings.basics.includes(c.care))).filter(free);
  if (!list.length) return null;
  const skip = S.suggest.skipDay === dayNum() ? S.suggest.skip : 0;
  return list[(dayNum() + skip) % list.length];
}

/* Called before Home draws: keep, swap or add today's suggestion. */
function refreshSuggestion() {
  const today = dayNum(), cur = S.tasks.find(t => t.suggested);
  if (cur && isStarted(cur)) {
    const done = cur.steps.every(s => s.done);
    if (!done || cur.day === today) return; // in progress, or finished today: leave it
  }
  if (S.suggest.offDay === today) { if (cur) S.tasks = S.tasks.filter(t => t !== cur); return; }
  const pick = pickSuggestion();
  if (cur && pick && sameTitle(cur.title, pick.title) && (cur.why || null) === (pick.why || null) && cur.day === today) return;
  S.tasks = S.tasks.filter(t => t !== cur);
  if (!pick) return;
  S.tasks.push({
    id: uid++, title: pick.title, suggested: true, why: pick.why || null, day: today, history: [],
    steps: pick.steps && pick.steps.length ? pick.steps.map(s => mk(s)) : splitTask(pick.title),
  });
}

Object.assign(ACT, {
  suggestOther() {
    const today = dayNum(), before = (S.tasks.find(t => t.suggested) || {}).title;
    if (S.suggest.skipDay === today) S.suggest.skip++; else { S.suggest.skipDay = today; S.suggest.skip = 1; }
    refreshSuggestion();
    const now = (S.tasks.find(t => t.suggested) || {}).title;
    toast(now && now !== before ? "Here's another idea." : "That's the only idea for now.");
    render();
  },
});
