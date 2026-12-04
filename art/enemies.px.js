// WorkBreak 98 foes: the longer the focus block, the bigger the foe the mage faces.
// Original art. Palette: ENDESGA 32. All foes face left (toward the hero), stand on their
// bottom row and are lit from the top-left like the rest of the scene.
//
// Build: node .claude/skills/pxl/bin/pxl.js build art/enemies.px.js --out art/out
// Then copy art/out/anims/{foe_*,spell_bolt,foe_poof}.png to src/assets/hero/.
//
// Tiers (current focus block): slime < 10 min, goblin 10-25, ogre 25-50, golem 50+.

include("palette.px.js")

// Two-frame shuffle with squash: body bobs, feet alternate.
const walk = (name, opts, draw) =>
  anim(name, { selout: "k", fps: 4, ...opts }, frame((c) => draw(c, 0)), frame((c) => draw(c, 1)))

// Tier 1: slime. Glossy jelly with a squash on the hop.
walk("foe_slime", { w: 12, h: 9 }, (c, f) => {
  const ry = f ? 3 : 4, rx = f ? 6 : 5, cy = 8 - ry
  c.ellipse(6, cy, rx, ry, "P")
  c.recolor({ P: "p" }, [0, cy + 2, 12, 9])                                             // underside
  c.ellipse(4, cy - ry + 2, 2, 1, "q")                                                 // sheen
  c.px(3, cy - ry + 1, "w")
  for (const x of [2, 5]) { c.px(x, cy, "w"), c.px(x + 1, cy, "w"), c.px(x, cy + 1, "k"), c.px(x + 1, cy + 1, "w") }
})

// Tier 2: goblin with a club.
walk("foe_goblin", { w: 13, h: 15 }, (c, f) => {
  const b = f
  c.rect(3, b, 6, 1, "g")
  c.rect(2, 1 + b, 8, 5, "g")
  c.rect(3, 1 + b, 4, 2, "h")                                           // lit brow
  c.px(0, 2 + b, "F"), c.px(1, 2 + b, "g"), c.px(10, 2 + b, "g"), c.px(11, 2 + b, "F") // ears
  c.px(3, 3 + b, "y"), c.px(2, 3 + b, "k")                              // eye
  c.hline(2, 5 + b, 2, "w")                                             // tooth
  c.hline(6, 5 + b, 4, "F")                                             // jaw shadow
  c.rect(3, 6 + b, 7, 4, "t")
  c.rect(7, 6 + b, 3, 4, "T")                                           // tunic shade side
  c.hline(3, 8 + b, 7, "n")                                             // belt
  c.px(2, 7 + b, "g")                                                   // hand
  c.line(1, 7 + b, 0, 2 + b, "T", 2)                                    // club
  c.px(0, 2 + b, "t")
  const [l, r] = f ? [3, 7] : [4, 6]
  c.rect(l, 10 + b, 2, 5 - b, "F")
  c.rect(r, 10 + b, 2, 5 - b, "G")
})

// Tier 3: ogre (purple-skinned) with a raised club.
walk("foe_ogre", { w: 20, h: 22 }, (c, f) => {
  const b = f
  c.rect(f ? 6 : 7, 16, 3, 6, "p")
  c.rect(f ? 12 : 11, 16, 3, 6, "k")
  c.ellipse(10, 11 + b, 7, 6, "P")
  c.rect(5, 14 + b, 11, 3, "T")
  c.hline(5, 14 + b, 11, "n")
  c.circ(7, 5 + b, 4, "P")
  c.px(5, 4 + b, "y"), c.px(4, 4 + b, "k")
  c.px(4, 7 + b, "w"), c.px(7, 7 + b, "w")
  c.rect(2, 9 + b, 3, 6, "P")
  c.line(2, 12 + b, 1, 1 + b, "T", 3)
  c.ellipse(1, 2 + b, 2, 2, "n")
  c.light([2, 1 + b, 6, 4])                                             // top-left catches light
  c.shade([12, 0, 8, 22])                                               // far side in shadow
})

// Tier 4: stone golem with glowing eyes and mossy shoulders.
walk("foe_golem", { w: 26, h: 28 }, (c, f) => {
  const b = f
  c.rect(f ? 7 : 8, 21, 5, 7, "e")
  c.rect(f ? 16 : 15, 21, 5, 7, "E")
  c.rect(5, 9 + b, 17, 13, "v")
  c.rect(6, 8 + b, 15, 1, "v")
  c.hline(6, 8 + b, 15, "g"), c.hline(8, 9 + b, 4, "h")                // moss
  c.rect(7, 1 + b, 10, 8, "v")
  c.rect(8, 1 + b, 4, 2, "W")                                           // lit crown
  c.hline(7, 4 + b, 3, "k")
  c.px(8, 4 + b, "l"), c.px(9, 4 + b, "l")
  c.line(14, 12 + b, 17, 17 + b, "e")                                   // cracks
  c.line(9, 14 + b, 11, 19 + b, "e")
  c.rect(1, 10 + b, 5, 9, "v")
  c.rect(0, 18 + b, 6, 5, "e")
  c.vline(1, 10 + b, 8, "W")
  c.shade([17, 0, 9, 28])
})

// Magic bolt from the staff gem: bright core, cyan trail.
anim("spell_bolt", { w: 10, h: 6, fps: 10, frames: 2 }, (c) => {
  c.hline(0, 3, 4, c.frame ? "b" : "c")
  c.hline(2, 2, 2, "c")
  c.circ(7, 3, 2, "c")
  c.circ(7, 3, 1, "l")
  c.px(7, 2, "w")
}, glow("cl", { r: 2, strength: 0.4 }))

// Defeat: a puff of smoke with sparks, four frames.
anim("foe_poof", { w: 18, h: 18, fps: 10, frames: 4 }, (c) => {
  const r = 3 + c.frame * 2
  c.circ(9, 10, r, c.frame < 2 ? "w" : "W")
  c.circ(5, 12, Math.max(1, r - 2), "W")
  c.circ(13, 12, Math.max(1, r - 2), "v")
  if (c.frame < 3) {
    c.px(9, 9 - c.frame * 2, "y")
    c.px(4 - c.frame, 5, "Y"), c.px(14 + c.frame, 5, "Y")
  }
})

// Lineup preview (not shipped).
include("hero.px.js")
scene("preview_foes", { w: 120, h: 34, bg: "#c0cbdc" },
  rect(0, 31, 120, 3, "t"), hline(0, 31, 120, "g"),
  stamp("hero_walk", 0, 4, { frame: 0 }),
  stamp("spell_bolt", 22, 12, { frame: 0 }),
  stamp("foe_slime", 34, 21, { frame: 0 }),
  stamp("foe_goblin", 48, 15, { frame: 0 }),
  stamp("foe_ogre", 64, 8, { frame: 0 }),
  stamp("foe_golem", 86, 1, { frame: 0 }),
  stamp("foe_poof", 102, 13, { frame: 1 }))
