/* ---------- Step splitter ----------
   Turns a task title into small steps, and a step into even smaller ones.
   The canned data here is the fallback; the live AI calls are at the bottom. */
const TASKS = [
  { k: /walk|outside|fresh air/i, steps: ["Get out of bed", "Put on a sweater", "Put on shoes", "Go out the door"] },
  { k: /water|drink/i, steps: ["Find a cup", "Fill it with water", "Take one sip"] },
  { k: /shower|bath|wash/i, steps: ["Walk to the bathroom", "Turn on the water", "Step in", "Let the water run over you"] },
  { k: /eat|food|breakfast|lunch|dinner|snack/i, steps: ["Go to the kitchen", "Pick one easy food", "Take one bite"] },
  { k: /teeth|brush/i, steps: ["Walk to the sink", "Put toothpaste on the brush", "Brush your front teeth"] },
  { k: /message|text|reply|email|call/i, steps: ["Pick up your phone", "Open the message", "Type one short line", "Press send"] },
  { k: /tidy|clean|dishes|laundry/i, steps: ["Pick one spot", "Pick up one thing", "Put it where it goes"] },
];
const GENERIC = ["Find a comfy spot", "Get one thing you need", "Do one tiny part of it"];
const SMALLER = {
  "Get out of bed": ["Sit up", "Put your feet on the floor", "Stand up"],
  "Sit up": ["Open your eyes", "Roll onto your side", "Push up with your arm"],
  "Stand up": ["Lean forward a little", "Push up with your legs"],
  "Put on a sweater": ["Find your sweater", "Pick it up", "Put one arm in", "Put the other arm in"],
  "Put on shoes": ["Find your shoes", "Sit down near them", "Put on one shoe", "Put on the other shoe"],
  "Go out the door": ["Walk to the door", "Put your hand on the handle", "Open the door", "Take one step outside"],
  "Find a cup": ["Walk to the kitchen", "Open the cupboard", "Pick up a cup"],
  "Fill it with water": ["Hold the cup under the tap", "Turn the tap on", "Turn the tap off"],
  "Take one sip": ["Lift the cup", "Take one small sip"],
  "Walk to the bathroom": ["Stand up", "Walk to the bathroom door", "Step inside"],
  "Turn on the water": ["Reach for the handle", "Turn it a little", "Feel if it's warm"],
  "Step in": ["Take off your clothes", "Step into the shower"],
  "Go to the kitchen": ["Stand up", "Walk to the kitchen"],
  "Walk to the kitchen": ["Stand up", "Take a few steps"],
  "Pick one easy food": ["Open the fridge or cupboard", "Look for one easy thing", "Take it out"],
  "Take one bite": ["Open it", "Take one bite"],
  "Walk to the sink": ["Stand up", "Walk to the sink"],
  "Put toothpaste on the brush": ["Pick up your toothbrush", "Open the toothpaste", "Squeeze a little on"],
  "Pick up your phone": ["Reach for your phone", "Unlock it"],
  "Open the message": ["Find the app", "Tap the message"],
  "Type one short line": ["Tap the text box", "Type one word", "Type a few more words"],
  "Pick one spot": ["Look around", "Choose the smallest spot"],
  "Pick up one thing": ["Walk over to it", "Reach for one thing"],
  "Find a comfy spot": ["Look around", "Sit or stand there"],
  "Get one thing you need": ["Think of one thing you need", "Go and get it"],
  "Do one tiny part of it": ["Pick the very first bit", "Do just that bit"],
  "Find your shoes": ["Look near the door", "Pick them up"],
};
const ALTS = {
  "Get out of bed": "Sit up in bed", "Put on a sweater": "Grab any top that's close", "Put on shoes": "Slip on any shoes",
  "Go out the door": "Open a window instead", "Find a cup": "Use any bottle you have", "Step in": "Wash your face at the sink",
  "Take one bite": "Have a few sips of juice", "Type one short line": "Send one emoji", "Pick up one thing": "Move one thing a little",
};
const GENERIC_ALTS = ["Do just a tiny part of it", "Try it sitting down", "Do it in your own way"];

/* Shared id counter for tasks and steps. */
let uid = 1;
const mk = (text, extra = {}) => ({ id: uid++, text, done: false, ...extra });
function splitTask(title) {
  const hit = TASKS.find(t => t.k.test(title));
  return (hit ? hit.steps : GENERIC).map(s => mk(s));
}
function smallerOf(step) {
  if (step.done || step.atom) return null;
  if (SMALLER[step.text]) return SMALLER[step.text].map(s => mk(s, { fresh: true }));
  return [mk("Take one slow breath", { atom: true, fresh: true }), mk(step.text, { atom: true, fresh: true })];
}

/* ---------- Live AI (optional) ----------
   Paste your Supabase function URL below to get steps from Gemini
   (see supabase/functions/split-task). Leave it empty to use only the canned steps above.
   Any error, timeout or odd answer falls back to the canned steps, so the app always works. */
const AI_URL = "https://brpxozhxpcusuunydzsa.supabase.co/functions/v1/split-task";
const MAX_DEPTH = 2; // how many times "Smaller!" can break an AI step down further

async function askAI(body, ms = 9000) {
  if (!AI_URL) return null;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(AI_URL, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: ctrl.signal });
    return res.ok ? await res.json() : null;
  } catch { return null; }
  finally { clearTimeout(timer); }
}

/* First steps for a new task: { steps }; { question, choices } when the AI isn't sure what it means (vague);
   { questions: [{ question, choices }] } when it's a big project and the AI wants a few details;
   or { crisis: true } when the AI flags a crisis.
   opts: { answer } what they meant, { sure: true } to always get steps, { big: true } for a big project. */
async function splitTaskAI(title, opts = {}) {
  const r = await askAI({ mode: "split", task: title, ...opts });
  if (r?.crisis) return { crisis: true };
  if (r?.question) return { question: r.question, choices: r.choices || [] };
  if (r?.questions?.length) return { questions: r.questions.map(q => ({ question: q.question, choices: q.choices || [] })) };
  return { steps: r?.steps?.length ? r.steps.map(s => mk(s)) : splitTask(opts.answer || title) };
}

/* "Smaller!": break every open step down one level.
   Returns the new list, null if nothing could shrink, or { crisis: true } if the AI flagged a crisis. */
async function smallerSteps(title, steps) {
  const todo = steps.filter(s => !s.done && !s.atom && (s.depth || 0) < MAX_DEPTH);
  if (!todo.length) return null;
  const r = await askAI({ mode: "smaller", task: title, steps: todo.map(s => s.text) });
  if (r?.crisis) return { crisis: true };
  const groups = r?.groups?.length === todo.length ? r.groups : null;
  let changed = false;
  const out = steps.flatMap(s => {
    const k = todo.indexOf(s);
    if (k < 0) return [s];
    const kids = groups ? groups[k].map(t => mk(t, { fresh: true, depth: (s.depth || 0) + 1 })) : smallerOf(s);
    if (!kids || !kids.length) return [s];
    changed = true;
    return kids;
  });
  return changed ? out : null;
}

/* "This doesn't fit": one gentler step in place of the given one, or { crisis: true }. */
async function altFor(title, step, steps) {
  const r = await askAI({ mode: "alt", task: title, step: step.text, steps: steps.map(s => s.text) });
  if (r?.crisis) return { crisis: true };
  if (r?.steps?.[0]) return { text: r.steps[0], atom: false };
  const alt = ALTS[step.text] || GENERIC_ALTS.find(g => g !== step.text);
  return { text: alt, atom: !SMALLER[alt] };
}
