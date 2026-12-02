# Behavioral activation app (prototype)

_Name not decided yet._

A clickable, mobile-first prototype of a gentle behavioral-activation app. It helps people with low energy do everyday things by breaking tasks into very small steps.

## Run it

Open `index.html` in a browser. No build step. For the best view, use a phone or a narrow window (about 390px wide).

Out of the box the app uses built-in example steps. To get real AI steps, set up the optional Gemini function below.

## What's in it

- Opening screen that gives 3–5 pixels for opening the app (once a day)
- Home with "Today's small things" and the next small step
- Add a task by typing or with a simulated voice screen
- Split screen: break a task into steps, tap "Smaller!" to break them down further, "Bigger" to go back
- When a task is too vague to break down (like "hydrate"), the AI says it isn't sure and asks what you mean, with a few guesses to tap, a box to say it your way, or "Just give me some steps"
- A calm moment after each step, with an optional mood check
- "Taking care of you" cards on Home for basics like water, food and a bathroom break: one tap counts, and you choose which cards show in Settings
- A pixel-art gallery that only grows, including turning your own photo into a pixel picture (12×12 or 16×16) that fills in as you go. The photo is processed in the browser and never uploaded
- Settings for notifications, private learning, a trusted contact, and "Start over" to clear saved data
- A "Need help now?" support screen

## Where data lives

There is no database. Tasks, artwork (including a photo turned into pixels), settings and today's log are saved in the browser's `localStorage` on that device only (`src/core/storage.js`). "Things you did today" and the care tiles start fresh each day. If storage is blocked, as in some private windows, the app still works but forgets everything on reload.

The only thing that leaves the device is the task or step text sent to the AI function, and only if it's set up. The app says so in two places: a note under the task box on the add screen, and a "Your privacy" section in Settings. Text that matches the crisis-word check goes to the support screen and is never sent.

## Crisis check

There are two layers:

1. **In the app** (`src/features/support/support.js`): a keyword list (for example "suicide", "want to die", "can't go on", "better off without me"). Anything typed that matches it, whether a new task, an answer to the AI's question, or an edited step, opens the "Need help now?" screen and is never sent to the AI. This works even without the AI.
2. **In the AI function**: Gemini is told to set `crisis` to true when anything hints at suicide, self-harm or not being able to go on, including indirect wording the keyword list can't catch. The function then answers `{ "crisis": true }` instead of steps, in all three modes (new task, "Smaller!" and "This doesn't fit"), and the app opens the support screen.

Neither layer is perfect, so the "Need help now?" button stays on every main screen.

## AI steps (optional): Supabase + Gemini

`supabase/functions/split-task/index.ts` is a Supabase Edge Function. It keeps the Gemini API key as a Supabase secret and asks Gemini (`gemini-3.5-flash-lite` by default) for steps. It handles three requests: first steps for a new task (or a clarifying question if the task is too vague), "Smaller!", and "This doesn't fit". If the function is missing, slow (over 9 seconds) or returns an error, the app quietly uses the built-in steps.

Set it up in the Supabase dashboard, no CLI needed:

1. Open a Supabase project. Reusing an old one is fine.
2. **Edge Functions → Secrets**: add `GEMINI_API_KEY` with your Google AI Studio key. You can also add `GEMINI_MODEL` to try another model.
3. **Edge Functions → Deploy a new function → Via editor**: name it `split-task`, paste in `supabase/functions/split-task/index.ts`, and deploy.
4. In the function's **Details** settings, turn off **Verify JWT** (also called "Enforce JWT verification"), so the app can call it without a Supabase login.
5. Copy the function URL (`https://<project-ref>.supabase.co/functions/v1/split-task`) into `AI_URL` at the bottom of `src/features/split/splitter.js`.

With the Supabase CLI, steps 2 to 4 are instead:

```bash
supabase secrets set GEMINI_API_KEY=your-key --project-ref <project-ref>
supabase functions deploy split-task --no-verify-jwt --project-ref <project-ref>
```

Check it from a terminal:

```bash
curl -X POST https://<project-ref>.supabase.co/functions/v1/split-task -H 'content-type: application/json' -d '{"mode":"split","task":"go for a walk"}'
```

Anyone who finds the function URL can call it and use up your Gemini quota. That's fine for a class prototype. On Google's free tier, prompts may be used to improve Google's models, so test with made-up tasks, not real personal ones. To remove the AI, delete the function and set `AI_URL` back to `""`.

## Project layout

Plain HTML, CSS and JavaScript with no build step. `index.html` is only the page shell; it loads everything below with ordinary `<link>` and `<script>` tags.

```
supabase/functions/split-task/   optional Gemini function (runs on Supabase, not in the browser)
index.html                  page shell + the list of CSS/JS files (load order matters)
src/
  styles/theme.css          colors, fonts, page reset, phone-sized shell
  styles/components.css     shared pieces: buttons, cards, chips, nav, sheets, toast
  core/icons.js             shared SVG icons (I)
  core/app.js               registries (V, ACT, SHEETS) and helpers: go, toast, esc, topbar, recordDone
  core/state.js             all app state (S) and its starting values
  core/storage.js           saves S to localStorage and loads it back on start
  core/render.js            draws the current screen and any open sheet
  core/main.js              page-wide click/keyboard/input listeners, first render
  features/
    opening/                first screen and the daily pixels for opening the app
    home/                   today's task cards, "Things you did today", "How this app works"
    care/                   "Taking care of you" tiles
    add/                    add a task by typing, ideas, simulated voice
    split/                  steps screen (split.js); built-in steps and the AI calls (splitter.js)
    after/                  calm moment and mood check after a step
    gallery/                pixel artwork (gallery.js), built-in pictures (pictures.js), own photo (photo.js)
    settings/               settings and the sample notifications preview
    support/                "Need help now?" screen and the crisis-word check
```

Each feature file adds to three shared registries:

- `V.name = () => "<html>"` is a screen, shown with `go("name")` or `data-go="name"`.
- `Object.assign(ACT, { name(e, el) { ... } })` adds actions, run by any element with `data-act="name"`.
- `SHEETS.name = () => "<html>"` is an overlay sheet, shown when `S.sheet = "name"`.

The scripts share globals instead of using modules so the app still opens straight from `file://`. If you add a new file, add its `<link>` or `<script>` tag to `index.html`: features go after `core/app.js` and before `core/state.js`.
