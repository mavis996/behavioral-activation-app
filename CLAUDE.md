# CLAUDE.md: Bit by Bit

Bit by Bit helps people with depression break everyday tasks into tiny steps. It is based on
behavioral activation: you don't wait for motivation; a small action comes first, and motivation follows.

The people using it may be having their worst day. Every change must pass one test:
**If someone has their worst day and does nothing, will opening this app make them feel worse?**
If the answer is yes, don't build it that way. Ask me instead.

## Run it

No build step, no framework, no package manager. Plain HTML, CSS and JavaScript.
- `python3 -m http.server 8765 --bind 127.0.0.1`, then open http://127.0.0.1:8765 (see `.claude/launch.json`)
- Check every change at phone width (about 390px).

## How the code is laid out

- `src/core/`: shared pieces. `app.js` holds the registries every feature adds to:
  `V` (screens), `ACT` (actions, wired to `data-act`), `SHEETS` (overlays). `state.js` is the state `S`,
  `storage.js` saves it to `localStorage`, `render.js` draws the current view.
- `src/features/<name>/`: one folder per feature (add, after, care, gallery, home, opening,
  settings, split, support), each with its own `.js` and `.css`.
- `src/features/split/splitter.js`: turns a task into steps. Canned steps on top, Gemini calls below.
- `supabase/functions/split-task/index.ts`: the server function that calls Gemini.
- `README.md`: the list of what the app does. It is the spec. Keep it true.

Follow the existing pattern. Do not add a framework, a build step or a dependency unless I ask.

## Before you change behavior: write a short spec first

When a request changes what the app *does* (not just wording or styling), first reply with a short plan
and wait for me to confirm. The plan must say:
1. What changes, and which files you will touch.
2. **What happens at the edges:** the AI fails or is slow; the AI's answer is vague or has the wrong shape;
   the list is empty; there is no saved data; storage is blocked; the user types something that matches
   the crisis check.
3. What the user sees in each of those cases.

Past problems came from gaps in the spec, not from bad code: the v1 "AI" only knew 7 kinds of tasks,
and the mood question only showed up on one of two paths. Name the edge cases before writing code.

## When you make a change

- **Change only what I asked for.** Don't rename, reword, restyle, reorder or "clean up" anything else,
  even if it looks wrong. If you think something else should change, tell me; don't do it.
- When you finish, list every file you changed and say in one line what changed in each.
- **No special cases for one item.** Don't add an `if` for one task, one step or one screen to make a
  single example work. Fix the rule or the data so it works for every case, or tell me why you can't.
- **The same rule on every path.** If the AI path and the canned path do the same job, they follow the
  same rules (for example, how many times "Smaller!" can break a step down). If they differ, say so.
- **Never fail silently.** A fallback is fine (the app must always work without the AI), but log it with
  `console.warn` and a short reason, so I can tell during testing whether steps came from the AI.
- Update `README.md` when what the app does changes.

## Words and tone

- Invite, never command: "Want to try…?", not "Your task is…" or "You need to…".
- Never use: goal, challenge, streak, overdue, failed, completion rate, earn (in user-facing text).
- Never mention missed days or how long someone was away.
- Skipping is always allowed and costs nothing. Progress only grows; nothing fades, resets or turns red.
- Keep text short and plain. Calm, not hype.
- Every button should say what it does. Gentle is good; vague is not
  (testers did not understand "Not this one" or "Set this aside for now").

## Safety and privacy: do not change without asking

- The "Need help now?" button stays on every main screen.
- The crisis check has two layers (keyword list in `support.js`, crisis flag from the AI). Any new place
  where the user types text must go through the keyword check before anything is sent to the AI.
- **Do not edit the wording in `src/features/support/support.js`** (the help screen and the safety plan)
  unless I ask. It is a draft that a clinician has to review.
- The safety plan, mood answers and anything that matched the crisis check stay on the phone and are
  **never** sent to the AI.
- Never put API keys or secrets in front-end code. The Gemini key lives only in the Supabase function.

## How I review your work

Bigger changes get a cold review by a model from another family (I use Gemini) before I keep them.
That review caught problems in the crisis content that a same-family review missed, so write code
and comments that someone with no context can follow.
