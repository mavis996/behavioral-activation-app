/* ---------- After a step ----------
   The calm moment after finishing a step or a care tile:
   an optional mood check, then the pixels you earned. */

const face = (i, size = 40) => {
  const curve = 26 + (i - 2) * 3.2;
  const tint = ["var(--line)", "var(--sand)", "var(--sand)", "var(--leaf-soft)", "var(--leaf-soft)"][i];
  return `<svg viewBox="0 0 40 40" width="${size}" height="${size}"><circle cx="20" cy="20" r="18" style="fill:${tint}"/><circle cx="14.5" cy="17" r="2" style="fill:var(--ink)"/><circle cx="25.5" cy="17" r="2" style="fill:var(--ink)"/><path d="M13 26 Q20 ${curve} 27 26" style="stroke:var(--ink);stroke-width:2;fill:none;stroke-linecap:round"/></svg>`;
};
const MOOD_LABELS = ["very low", "low", "about the same", "a little lighter", "a bit better"];

V.after = () => {
  const l = S.last || { text: "" };
  let lower;
  if (S.afterStage === "mood") {
    lower = `<section class="card" style="gap:16px">
      <h2>How do you feel now?</h2>
      <div class="faces" role="group" aria-label="How do you feel now?">
        ${[0,1,2,3,4].map(i => `<button class="face" data-act="mood" data-v="${i}" aria-label="${MOOD_LABELS[i]}" aria-pressed="${S.mood === i}">${face(i, 52)}</button>`).join("")}
      </div>
      <div class="face-labels"><span>very low</span><span>a bit better</span></div>
      <button class="link" data-act="moodSkip">Skip</button>
    </section>`;
  } else {
    lower = `<section class="card fade-in" style="gap:16px">
      ${S.mood !== null ? `<p class="muted">Thanks for telling me.</p>` : ""}
      <div class="px-count"><span class="dot"></span><span>You have <b>${S.pixels}</b> pixel${S.pixels === 1 ? "" : "s"} for your artwork.</span></div>
      <button class="btn btn-earth" data-go="gallery">Add to my artwork</button>
      <button class="btn btn-soft" data-go="home">Back home</button>
    </section>`;
  }
  return `<div class="screen center">
    <div class="after-hero fade-in" aria-hidden="true">${SCENES[1]}</div>
    <div class="stack" style="text-align:center; gap:8px">
      <h1>You did that. That's enough for now.</h1>
      <p class="muted">${esc(l.text)}</p>
    </div>
    ${lower}
  </div>`;
};

Object.assign(ACT, {
  mood(e, el) {
    const v = +el.dataset.v; S.mood = v;
    S.moods.push({ v, text: S.last && S.last.private ? "" : (S.last && S.last.text || "").replace(/^Done: /, "").replace(/^“|”, all of it\.$/g, "") });
    S.afterStage = "art"; render();
  },
  moodSkip() { S.mood = null; S.afterStage = "art"; render(); },
});
