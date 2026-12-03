// Shared palette for all WorkBreak 98 art: ENDESGA 32 (lospec.com/palette-list/endesga-32),
// with one-char mnemonic keys and ramps wired dark -> light for shade()/light()/selout.
// Every art file includes this first, so hero, world and foes share one color language.

pal({
  k: "#181425",                                   // ink (outline fallback)
  B: "#262b44", b: "#124e89", c: "#0099db", l: "#2ce8f5",       // blues: robe, hat, magic
  o: "#d77643", Y: "#feae34", y: "#fee761",        // gold band, sparks
  d: "#c28569", s: "#e4a672", S: "#e8b796",        // skin
  v: "#8b9bb4", W: "#c0cbdc", w: "#ffffff",        // cloth white, snow, clouds
  T: "#733e39", t: "#b86f50", n: "#3e2731",        // wood, dirt, boots
  G: "#193c3e", F: "#265c42", g: "#3e8948", h: "#63c74d",       // greens
  E: "#3a4466", e: "#5a6988",                      // slate (far hills, stone shadow)
  r: "#a22633", R: "#e43b44", O: "#f77622",        // reds, fire
  p: "#68386c", P: "#b55088", q: "#f6757a",        // purples / pinks
  a: "#ead4aa",                                    // canvas cream
})
ramps("kBbcl", "oYy", "TdsS", "evWw", "nTto", "GFgh", "kEe", "rRO", "pPq", "ta")
