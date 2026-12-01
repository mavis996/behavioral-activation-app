# Behavioral activation app (prototype)

_Name not decided yet._

A clickable, mobile-first prototype of a gentle behavioral-activation app. It helps people with low energy do everyday things by breaking tasks into very small steps.

## Run it

Open `index.html` in a browser. No build step and no backend. For the best view, use a phone or a narrow window (about 390px wide).

## What's in it

- Opening moment with rotating kind messages
- Home with "Today's small things" and the next small step
- Add a task by typing or with a simulated voice screen
- Split screen: break a task into steps, tap "Smaller!" to break them down further, "Bigger" to go back
- A calm moment after each step, with an optional mood check
- "Taking care of you" cards on Home for basics like water, food and a bathroom break: one tap counts, and you choose which cards show in Settings
- A pixel-art gallery that only grows, including turning your own photo into a pixel picture (12×12 or 16×16) that fills in as you go. The photo is processed in the browser and never uploaded
- Settings for notifications, private learning, and a trusted contact
- A "Need help now?" support screen

Task splitting uses mock data, not a live AI model. All state, including an uploaded photo, is kept in memory and resets on reload.

## Project layout

Plain HTML, CSS and JavaScript with no build step. `index.html` is only the page shell; it loads everything below with ordinary `<link>` and `<script>` tags.

```
index.html                  page shell + the list of CSS/JS files (load order matters)
src/
  styles/theme.css          colors, fonts, page reset, phone-sized shell
  styles/components.css     shared pieces: buttons, cards, chips, nav, sheets, toast
  core/icons.js             shared SVG icons (I)
  core/app.js               registries (V, ACT, SHEETS) and helpers: go, toast, esc, topbar, recordDone
  core/state.js             all app state (S) and its starting values
  core/render.js            draws the current screen and any open sheet
  core/main.js              page-wide click/keyboard/input listeners, first render
  features/
    opening/                first screen and its rotating messages
    home/                   today's task cards, "Things you did today", "How this app works"
    care/                   "Taking care of you" tiles
    add/                    add a task by typing, ideas, simulated voice
    split/                  steps screen (split.js) and the mock AI step data (splitter.js)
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
