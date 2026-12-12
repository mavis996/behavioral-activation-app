# Bit by Bit (prototype)

_Working name. To change it in the app, edit `APP_NAME` in `src/core/app.js` and the `<title>` in `index.html`._

A clickable, mobile-first prototype of a gentle behavioral-activation app. It helps people with low energy do everyday things by breaking tasks into very small steps.

## Run it

Open `index.html` in a browser. No build step. For the best view, use a phone or a narrow window (about 390px wide).

Out of the box the app uses built-in example steps. To get real AI steps, set up the optional Gemini function below.

## What's in it

- Opening screen that gives 3–5 pixels for opening the app (once a day)
- Home with "Today's small things", one line of guidance under the title, and the next small step. Once anything is done, a small line under the title ("3 small things done today") opens the full list; it never shows at zero. One suggested task a day, but only once the app has learned what helps (Learning is on and there are at least 3 finished tasks with a before and after mood): "Something that helped you before", picked on the phone from the tasks that lifted the mood most (never one followed by feeling worse), with the reason and the steps they did. "Suggest something else" swaps it. Settings → Prototype tools → "Fill in a sample week" shows the personal version right away. Tasks you add yourself come first (newest on top), then the app's suggestion, then anything finished today. The first time someone opens the app, a small hint points at the Start button on the first task
- New users: the Gallery tab, pixel counts and artwork mentions stay hidden until the first finished task; then a short sheet introduces Gallery. Everything else (welcome screen, suggestion, care pills, Start hint) shows from the start
- On a task card, Skip sets the current step aside until tomorrow; if every step left is skipped, the card rests until tomorrow with "Bring it back". Tapping the next-step box opens all steps
- Tapping a care pill asks "I did this / Not yet" first, so a stray tap doesn't count
- After a step or a finished task, the artwork is mentioned ("You can add pixels in Gallery whenever you like"), never pushed; Back home is the only button
- Add a task by typing or with a simulated voice screen
- Split screen: break a task into steps, tap "Smaller!" to break them down further, "Bigger" to go back
- When a task is too vague to break down (like "hydrate"), the AI says it isn't sure and asks what you mean, with a few guesses to tap, a box to say it your way, or "Just give me some steps"
- A calm moment after each step. Mood is asked only twice per task, both optional: when you tap Start, and when you finish the last step. Each answer is one of six faces (very low, low, so-so, fairly okay, okay, good) and then, if you like, a few words to tap (tired, anxious, sad, numb, overwhelmed, calm, relieved, hopeful, proud). The before/after pair is kept with the task, shown after finishing, in the note when you tap a pixel, and in "What helps you" (which only lists tasks that lifted your mood)
- "Taking care of you" on Home, as small pills near the top (above the task cards) for basics like water, food and a bathroom break: one tap counts, and you choose which cards show in Settings
- A pixel-art gallery that only grows, including turning your own photo into a pixel picture (48×48 or 64×64) that fills in as you go. The built-in pictures are 64×64 public-domain landscape paintings (see Picture credits). Each pixel you earn uncovers a 4×4 block, so a picture takes 144 or 256 pixels to finish, about the same pace as the old 12×12 and 16×16 ones. You see a preview first. The simple version is made in the browser; if the AI function is set up, you can also tap "Try an AI version" and pick whichever you like. You can name the picture on the preview, and rename or delete it later from the Gallery. Deleting a photo picture gives back the pixels placed on it
- Settings for notifications, private learning, a trusted contact, and "Start over" to clear saved data
- A "Need help now?" screen: urgent help first (988, emergency number), then **My safety plan**, the six core steps of a safety plan in order: warning signs, things I can do on my own, people and places that take my mind off things, people I can ask for help (includes the trusted contact), professionals and crisis lines (includes 988 and the Crisis Text Line), and making my space safer. People fill it in on a calmer day from that screen or from Settings. It is saved only on the phone and never sent to the AI.

  > **Before this ships:** the safety plan and help screen wording (`src/features/support/support.js`) is a draft and must be reviewed by a clinician.

## Picture credits

The Gallery's built-in pictures are public-domain paintings from Wikimedia Commons, turned into 64×64 pixel pictures (`src/features/gallery/paintings.js`):

- *The Water Lily Pond* (1899), Claude Monet: https://commons.wikimedia.org/wiki/File:The_Water-Lily_Pond_1899_Claude_Monet_Metropolitan.jpg
- *Poppy Field* (1873), Claude Monet: https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Poppy_Field_-_Google_Art_Project.jpg
- *Almond Blossom* (1890), Vincent van Gogh: https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Almond_blossom_-_Google_Art_Project.jpg
- *Cliff Walk at Pourville* (1882), Claude Monet: https://commons.wikimedia.org/wiki/File:Claude_Monet_-_Cliff_Walk_at_Pourville_-_Google_Art_Project.jpg
- *Wheat Field with Cypresses* (1889), Vincent van Gogh: https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_-_Wheat_Field_with_Cypresses_(National_Gallery_version).jpg

Artworks saved before this change (the earlier drawn garden, hills and cat) keep working.

## Where data lives

There is no database. Tasks, artwork (for a photo, only its grid of colors; the photo itself is dropped after the preview), settings and today's log are saved in the browser's `localStorage` on that device only (`src/core/storage.js`). "Things you did today" and the care tiles start fresh each day. If storage is blocked, as in some private windows, the app still works but forgets everything on reload.

Two things can leave the device, and only if the AI function is set up: task and step text, and a photo, only when someone taps "Try an AI version" on the photo preview. The photo is sent as a 768 × 768 square copy, which drops hidden details such as where it was taken. The app says so in two places: a note under the task box on the add screen, and a "Your privacy" section in Settings. Text that matches the crisis-word check goes to the support screen and is never sent.

## Crisis check

There are two layers:

1. **In the app** (`src/features/support/support.js`): a keyword list (for example "suicide", "want to die", "can't go on", "better off without me"). Anything typed that matches it, whether a new task, an answer to the AI's question, or an edited step, opens the "Need help now?" screen and is never sent to the AI. This works even without the AI.
2. **In the AI function**: Gemini is told to set `crisis` to true when anything hints at suicide, self-harm or not being able to go on, including indirect wording the keyword list can't catch. The function then answers `{ "crisis": true }` instead of steps, in all three modes (new task, "Smaller!" and "This doesn't fit"), and the app opens the support screen.

Neither layer is perfect, so the "Need help now?" button stays on every main screen.

## AI steps (optional): Supabase + Gemini

`supabase/functions/split-task/index.ts` is a Supabase Edge Function. It keeps the Gemini API key as a Supabase secret and asks Gemini (`gemini-3.5-flash-lite` by default) for steps. It handles three requests: first steps for a new task (or a clarifying question if the task is vague, or a few follow-up questions if it's a big project), "Smaller!", and "This doesn't fit". If the function is missing, slow (over 9 seconds) or returns an error, the app quietly uses the built-in steps.

Set it up in the Supabase dashboard, no CLI needed:

1. Open a Supabase project. Reusing an old one is fine.
2. **Edge Functions → Secrets**: add `GEMINI_API_KEY` with your Google AI Studio key. You can also add `GEMINI_MODEL` to try another model. For the photo "AI version", the function uses `gemini-2.5-flash-image`; set `GEMINI_IMAGE_MODEL` to use a different image model.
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

Anyone who finds the function URL can call it and use up your Gemini quota. That's fine for a class prototype. Image generation (the photo "AI version") usually costs money per picture and may not be included in the free tier, so check pricing in Google AI Studio before you turn it on. Test it with photos you'd be fine sharing, not photos of real people. On Google's free tier, prompts may be used to improve Google's models, so test with made-up tasks, not real personal ones. To remove the AI, delete the function and set `AI_URL` back to `""`.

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
