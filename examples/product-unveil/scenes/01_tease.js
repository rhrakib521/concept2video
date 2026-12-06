// Tease: the problem as one-word cards, one card per cue (each cue is N beats long), a flash on every cut.
export default async function (k) {
  const { cue, cueEnd } = k;
  k.camSet([0, 0, 16], [0, 0, 0]);
  k.cues.forEach((c, i) => {
    const last = i === k.cues.length - 1;
    k.flash(cue(i), { color: last ? k.color(2) : '#dbe6ff', dur: 0.25 });   // on the light theme a white flash is invisible: use a tint
    const card = k.title(c.text, { at: cue(i, 0.02), size: last ? 110 : 150, y: 0.47 });
    if (!last) k.tl.set(card, { opacity: 0 }, cueEnd(i));                    // hard cut on the beat (no overlap with the next card)
  });
}
