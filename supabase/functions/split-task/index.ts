/* Supabase Edge Function: split-task
   Breaks a task into tiny steps with Gemini. The Gemini key lives here as a Supabase secret
   (GEMINI_API_KEY), never in the app. The app sends one of:
     { mode: "split",   task }                 -> { steps: string[] }      first steps for a new task,
                                                 or { question, choices }  if it's vague (what do they mean?)
                                                 or { questions: [{ question, choices }] }
                                                                            if it's a big project (what are the details?)
       (add answer: "..." with what they meant, or sure: true, to always get steps;
        add big: true when it's a big project, so the steps only get them started)
     { mode: "smaller", task, steps: string[] } -> { groups: string[][] }   each step broken down further
     { mode: "alt",     task, step, steps }     -> { steps: [string] }      a gentler swap for one step
     { mode: "pixel",   image, mime }           -> { image, mime }          a photo redrawn as pixel art
       (image is base64 without the "data:" prefix; only sent when the person taps "Try an AI version")
   In every text mode, if anything they wrote hints at suicide, self-harm or not wanting to go on,
   the answer is { crisis: true } instead, and the app opens its support screen.
   Nothing is stored. */

const KEY = Deno.env.get("GEMINI_API_KEY");
const MODEL = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.5-flash-lite";
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
// Image model for "pixel". Set GEMINI_IMAGE_MODEL to use another one.
const IMAGE_MODEL = Deno.env.get("GEMINI_IMAGE_MODEL") ?? "gemini-2.5-flash-image";
const IMAGE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${IMAGE_MODEL}:generateContent`;
const PIXEL_PROMPT = `Redraw this photo as simple pixel art, as if drawn on a 64 by 64 grid: large square pixels, flat colors, a small palette, clear shapes.
Keep the main subject centered and easy to recognize, and keep its real colors. Use a simple, plain background.
Square image. No text, no border, no frame, no grid lines.`;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM = `You help someone with very low energy (for example, during depression) do everyday things by breaking them into small steps.
Every step is one small, concrete action of 2 to 7 plain words, starting with a verb.
Be warm and never judging. No numbering, emoji, explanations, "try to" or "just".
Stay on their task. Don't assume they are in bed or lying down unless the task says so.
Safety comes first. If anything they wrote hints at suicide, self-harm, wanting to die, not wanting to be here,
being a burden, or not being able to go on (even said indirectly, like "I can't do this anymore" or "what's the point"),
set crisis to true and leave every other field empty. Never break such a task into steps.
Ordinary tiredness or a hard day ("I'm exhausted", "today is rough") is not a crisis.`;

const CRISIS = { type: "boolean" };
const STEPS = {
  type: "object",
  properties: { crisis: CRISIS, steps: { type: "array", items: { type: "string" }, maxItems: 6 } },
  required: ["crisis"],
};
// For a new task: steps (clear), one question with guesses (vague), or a few follow-up questions (big).
const QUESTION = {
  type: "object",
  properties: {
    question: { type: "string" },
    choices: { type: "array", items: { type: "string" }, maxItems: 4 },
  },
  required: ["question", "choices"],
};
const SPLIT = {
  type: "object",
  properties: {
    crisis: CRISIS,
    kind: { type: "string", enum: ["clear", "vague", "big"] },
    question: { type: "string" },
    choices: { type: "array", items: { type: "string" }, maxItems: 3 },
    questions: { type: "array", items: QUESTION, maxItems: 3 },
    steps: { type: "array", items: { type: "string" }, maxItems: 6 },
  },
  required: ["crisis", "kind"],
};
const GROUP = {
  type: "object",
  properties: { steps: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 6 } },
  required: ["steps"],
};
const GROUPS = {
  type: "object",
  properties: { crisis: CRISIS, groups: { type: "array", items: GROUP } },
  required: ["crisis"],
};
const CRISIS_REPLY = { crisis: true };

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "content-type": "application/json" } });
const short = (v: unknown, max: number) => typeof v === "string" ? v.trim().slice(0, max) : "";
const list = (v: unknown) => Array.isArray(v) ? v.slice(0, 8).map(s => short(s, 120)).filter(Boolean) : [];
const clean = (v: unknown) => list(v).map(s => s.replace(/[.!]+$/, "").slice(0, 80)).filter(Boolean);

async function ask(prompt: string, schema: object) {
  const res = await fetch(GEMINI_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": KEY! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json", responseJsonSchema: schema, maxOutputTokens: 1024 },
    }),
  });
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const parts: { text?: string; thought?: boolean }[] = data.candidates?.[0]?.content?.parts ?? [];
  const text = parts.filter(p => !p.thought).map(p => p.text ?? "").join("");
  if (!text) throw new Error(`Gemini gave no answer (${data.candidates?.[0]?.finishReason ?? "no candidates"})`);
  return JSON.parse(text);
}

async function pixelArt(image: string, mime: string) {
  const res = await fetch(IMAGE_URL, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": KEY! },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ inlineData: { mimeType: mime, data: image } }, { text: PIXEL_PROMPT }] }],
      generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: "1:1" } },
    }),
  });
  if (!res.ok) throw new Error(`Gemini image ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const data = await res.json();
  const parts: { inlineData?: { mimeType?: string; data?: string } }[] = data.candidates?.[0]?.content?.parts ?? [];
  const out = parts.find(p => p.inlineData?.data)?.inlineData;
  if (!out?.data) throw new Error(`Gemini gave no picture (${data.candidates?.[0]?.finishReason ?? data.promptFeedback?.blockReason ?? "no candidates"})`);
  return { image: out.data, mime: out.mimeType ?? "image/png" };
}

Deno.serve(async req => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);
  if (!KEY) return json({ error: "GEMINI_API_KEY is not set" }, 500);

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return json({ error: "Send JSON" }, 400); }

  if (body.mode === "pixel") {
    const image = typeof body.image === "string" ? body.image : "";
    const mime = body.mime === "image/png" ? "image/png" : "image/jpeg";
    if (!image || image.length > 2_000_000 || !/^[A-Za-z0-9+/]+=*$/.test(image)) return json({ error: "Send a small base64 image" }, 400);
    try { return json(await pixelArt(image, mime)); }
    catch (err) {
      console.error(err);
      return json({ error: "The AI couldn't make a picture. The app will use its own version." }, 502);
    }
  }

  const task = short(body.task, 400);
  if (!task) return json({ error: "Missing task" }, 400);
  const others = list(body.steps);

  try {
    if (body.mode === "split") {
      const how = `Give 3 to 5 steps that take them from where they are now all the way through the task. The last step is the moment it's done (for example, "Take a sip of water"). Spend most steps on the task itself, not on getting up or moving around.`;
      const howBig = `This is a big project that won't get done in one go, so don't try to cover all of it. Give 3 to 5 steps that get them started on the very next small piece, fitted to what they told you. The last step is a small win they can finish today (for example, "Write one sentence of the intro").`;
      const answer = short(body.answer, 300);
      if (answer || body.sure === true) {
        const r = await ask(`Task: "${task}"${answer ? `\nWhat they told you: "${answer}"` : ""}\n${body.big === true ? howBig : how}`, STEPS);
        if (r.crisis === true) return json(CRISIS_REPLY);
        const steps = clean(r.steps);
        if (!steps.length) throw new Error("No steps");
        return json({ steps });
      }
      const r = await ask(`Task: "${task}"
First decide which kind of task this is, and set kind:
- "vague": you can't tell what they actually want to do and would have to guess (one broad word like "eat", "hydrate" or "organize", a feeling, or something that could mean very different actions). Write one short, kind question that offers your best guess, like "Do you mean drinking some water?", and give 2 or 3 short, specific versions of the task as choices, like "Drink a glass of water". Leave questions and steps empty.
- "big": you know what they mean, but it's a large project that takes many sittings (like "make a game", "write an essay", "plan a trip" or "apply for jobs"), and good first steps depend on details you don't know. Don't ask what they mean. Ask 2 or 3 short, friendly follow-up questions about the details that would change where to start (for "write an essay": what the assignment is about, how long it needs to be, how far along they are). Give each question 2 to 4 short, likely answers as choices. Leave question, choices and steps empty.
- "clear": you can tell what to do. Everyday things are clear even when they feel hard or take a while, like "do the dishes", "shower" or "clean my room". Fill steps. ${how}`, SPLIT);
      if (r.crisis === true) return json(CRISIS_REPLY);
      if (r.kind === "vague") {
        const question = short(r.question, 140);
        if (question) return json({ question, choices: clean(r.choices).slice(0, 3) });
      }
      if (r.kind === "big") {
        const questions = (Array.isArray(r.questions) ? r.questions : [])
          .map((q: { question?: unknown; choices?: unknown }) => ({ question: short(q?.question, 120), choices: clean(q?.choices).slice(0, 4) }))
          .filter((q: { question: string }) => q.question)
          .slice(0, 3);
        if (questions.length) return json({ questions });
      }
      const steps = clean(r.steps);
      if (!steps.length) throw new Error("No steps and no question");
      return json({ steps });
    }
    if (body.mode === "smaller") {
      if (!others.length) return json({ error: "Missing steps" }, 400);
      const r = await ask(`Task: "${task}"\nBreak each step below into 2 to 4 smaller steps that do only what that one step does. Don't pull in anything from the other steps, and don't repeat steps. Return one group per step, in the same order.\n${others.map((s, i) => `${i + 1}. ${s}`).join("\n")}`, GROUPS);
      if (r.crisis === true) return json(CRISIS_REPLY);
      const groups = Array.isArray(r.groups) ? r.groups.map((g: { steps?: unknown }) => clean(g?.steps)) : [];
      if (groups.length !== others.length) throw new Error(`Expected ${others.length} groups, got ${groups.length}`);
      return json({ groups });
    }
    if (body.mode === "alt") {
      const step = short(body.step, 120);
      if (!step) return json({ error: "Missing step" }, 400);
      const r = await ask(`Task: "${task}"\nTheir steps: ${others.join("; ")}\nThis step doesn't work for them right now: "${step}". Give exactly one different, gentler step that does the same job.`, STEPS);
      if (r.crisis === true) return json(CRISIS_REPLY);
      const steps = clean(r.steps).slice(0, 1);
      if (!steps.length) throw new Error("No alternative step");
      return json({ steps });
    }
    return json({ error: "mode must be split, smaller, alt or pixel" }, 400);
  } catch (err) {
    console.error(err);
    return json({ error: "The AI didn't answer. The app will use its built-in steps." }, 502);
  }
});
