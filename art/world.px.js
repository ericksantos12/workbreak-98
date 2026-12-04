// WorkBreak 98 world: side-scrolling parallax layers and the campsite.
// Original art, loosely inspired by bright fantasy pixel landscapes. Palette: ENDESGA 32.
//
// Build: node .claude/skills/pxl/bin/pxl.js build art/world.px.js --out art/out
// Then copy art/out/scenes/world_{sky,clouds,mountains,hills,ground,camp}.png and
// art/out/anims/camp_fire.png to src/assets/hero/ (preview_* scenes are not shipped).
//
// Every layer is 160x48 and wraps horizontally (whatever leaves the right edge comes back
// on the left), so the UI can scroll it with repeat-x at different speeds. The ground top
// is row 40, where the hero stands. Depth comes from value: far layers are pale and
// desaturated, near layers are dark and saturated. Light comes from the top-left.

include("palette.px.js")

const WW = 160, WH = 48, GROUND = 40
const TAU = Math.PI * 2
// A wave that repeats exactly every WW pixels.
const wave = (x, parts) => parts.reduce((sum, [n, a, p]) => sum + a * Math.sin((x / WW) * TAU * n + p), 0)
// Draw at x and one period left/right so shapes crossing an edge wrap around.
const wrapX = (x, draw) => [x - WW, x, x + WW].forEach(draw)

// Sky: a few clean bands, deep blue above and a pale haze near the horizon.
scene("world_sky", { w: WW, h: WH },
  rect(0, 0, WW, 7, "b"), rect(0, 7, WW, 41, "c"),
  dither(0, 5, WW, 2, "b", "c", 0.5),
  dither(0, 24, WW, 4, "c", "W", 0.25), rect(0, 28, WW, 20, "W"), dither(0, 28, WW, 2, "c", "W", 0.5))

// Clouds: flat bottoms, lit tops, shaded undersides.
const cloud = (c, x, y, w) => wrapX(x, (cx) => {
  c.ellipse(cx, y, w, 3, "w")
  c.ellipse(cx - Math.round(w / 2), y + 1, Math.round(w / 2) + 1, 2, "w")
  c.ellipse(cx + Math.round(w / 3), y - 2, Math.round(w / 2), 3, "w")
  c.rect(cx - w, y + 2, w * 2 + 1, 2, "W")
  c.hline(cx - w + 2, y + 4, w * 2 - 3, "W")
})
scene("world_clouds", { w: WW, h: WH }, (c) => {
  cloud(c, 26, 9, 10)
  cloud(c, 94, 5, 7)
  cloud(c, 136, 13, 6)
})

// Two mountain ranges: a pale far one with snow, a darker nearer one.
scene("world_mountains", { w: WW, h: WH }, (c) => {
  const far = (x) => Math.round(22 + wave(x, [[2, 8, 0.4], [3, 4, 1.7], [7, 1.5, 0.2]]))
  for (let x = 0; x < WW; x++) {
    const y = far(x)
    const lit = far(x + 1) < y || (far(x + 1) === y && far(x - 1) > y)
    c.vline(x, y, WH - y, lit ? "W" : "v")
    if (y < 18) c.vline(x, y, Math.min(4, 19 - y), lit ? "w" : "W")
  }
  const near = (x) => Math.round(31 + wave(x, [[3, 3, 2.6], [5, 2, 0.9], [11, 0.8, 0.3]]))
  for (let x = 0; x < WW; x++) {
    const y = near(x)
    const lit = near(x + 1) < y
    c.vline(x, y, WH - y, lit ? "e" : "E")
  }
})

// Rolling hills with round trees: leaf clumps lit top-left, shadow bottom-right.
const tree = (c, x, base, r) => wrapX(x, (tx) => {
  c.rect(tx, base - 4, 2, 5, "T")
  c.px(tx, base - 4, "t")
  const top = base - 4 - r
  c.circ(tx + 1, top, r, "F")
  c.circ(tx, top - 1, r - 1, "g")
  c.circ(tx - 1, top - 2, Math.max(1, r - 3), "h")
  c.circ(tx + r - 1, top + r - 2, Math.max(1, Math.floor(r / 2)), "F")  // lower-right clump in shade
  c.px(tx - r + 2, top - 1, "h")
})
scene("world_hills", { w: WW, h: WH }, (c) => {
  const top = (x) => Math.round(34 + wave(x, [[2, 2.5, 2.1], [4, 1.2, 0.5]]))
  for (let x = 0; x < WW; x++) {
    c.vline(x, top(x), WH - top(x), "F")
    c.px(x, top(x), top(x + 1) < top(x) ? "h" : "g")
    c.px(x, top(x) + 1, "g")
  }
  ;[[10, 4], [33, 3], [54, 5], [79, 3], [102, 4], [125, 5], [147, 3]].forEach(([x, r]) => tree(c, x, top(x) + 1, r))
})

// Ground: grass lip overhanging the dirt, a worn path and a few stones with highlights.
scene("world_ground", { w: WW, h: WH }, (c) => {
  c.rect(0, GROUND, WW, WH - GROUND, "t")
  c.rect(0, GROUND + 4, WW, WH - GROUND - 4, "T")
  c.hline(0, GROUND, WW, "h")
  c.hline(0, GROUND + 1, WW, "g")
  for (let x = 0; x < WW; x += 4) {
    c.px(x + 1, GROUND - 1, "h")                          // blades above the lip
    if (x % 12 === 0) c.px(x + 2, GROUND - 1, "g")
    c.px(x + 2, GROUND + 2, x % 8 ? "g" : "F")            // grass drips over the dirt
  }
  for (let x = 0; x < WW; x += 20) {
    c.rect(x + 6, GROUND + 5, 4, 2, "e")                  // stone, lit top-left
    c.px(x + 6, GROUND + 5, "v"), c.px(x + 7, GROUND + 5, "v")
    c.hline(x + 6, GROUND + 7, 4, "E")
    c.hline(x + 13, GROUND + 3, 3, "t")                   // pebbles on the path
    c.px(x + 16, GROUND + 6, "n")
  }
})

// Campsite props over the same world: an outlined canvas tent and a stone ring.
scene("world_camp", { w: WW, h: WH }, (c) => {
  const base = GROUND + 1, apex = [30, 22]
  c.poly([13, base, apex[0], apex[1], 47, base], "a")        // lit front flank
  c.poly([apex[0], apex[1], 47, base, 38, base], "t")        // shaded side
  c.poly([32, base, 37, 30, 42, base], "n")                  // dark opening
  c.poly([34, base, 37, 33, 40, base], "r")                  // warm interior
  c.line(13, base - 1, apex[0], apex[1], "T")                // outline edges
  c.line(apex[0], apex[1], 47, base - 1, "T")
  c.line(apex[0], apex[1] - 2, apex[0], apex[1], "T")        // pole tip
  c.line(10, base, 13, base - 1, "T"), c.line(50, base, 47, base - 1, "T")   // guy ropes
  c.hline(14, base, 33, "T")
  for (const x of [59, 62, 65, 68, 71]) {                    // stones ringing the fire
    c.rect(x, GROUND, 3, 2, "e")
    c.px(x, GROUND, "v")
  }
})

// Campfire: crossed logs and layered flames (red outside, yellow core), sparks rising.
anim("camp_fire", { w: 14, h: 18, frames: 6, fps: 8 },
  (c) => {
    const k = c.phase * TAU
    const sway = Math.round(Math.sin(k) * 1.2)
    const lick = Math.round(Math.sin(k * 2 + 1) * 1.5)
    c.poly([2, 15, 6 + sway, 2 + Math.abs(lick), 12, 15], "R")
    c.poly([3, 15, 7 - sway, 5 + Math.abs(sway), 11, 15], "O")
    c.poly([5, 15, 7 + sway, 9, 9, 15], "y")
    c.px(7, 13, "w")
    c.line(1, 17, 12, 13, "T", 2)
    c.line(1, 13, 12, 17, "t", 2)
    c.px(1, 13, "a"), c.px(12, 13, "o")                      // cut log ends
    const spark = (x, offset) => {
      const y = 7 - ((c.frame + offset) % 6) * 1.5
      if (y > 0) c.px(x, Math.round(y), (c.frame + offset) % 2 ? "Y" : "y")
    }
    spark(4, 0)
    spark(10, 3)
  },
  glow("ROy", { r: 3, strength: 0.3 }))

// Composite previews (not shipped): the UI stacks the same layers.
include("hero.px.js")
scene("preview_trail", { w: WW, h: WH },
  stamp("world_sky", 0, 0), stamp("world_clouds", 0, 0), stamp("world_mountains", 0, 0),
  stamp("world_hills", 0, 0), stamp("world_ground", 0, 0), stamp("hero_walk", 30, GROUND - 27, { frame: 0 }))
scene("preview_camp", { w: WW, h: WH },
  stamp("world_sky", 0, 0), stamp("world_clouds", 0, 0), stamp("world_mountains", 0, 0),
  stamp("world_hills", 0, 0), stamp("world_ground", 0, 0), stamp("world_camp", 0, 0),
  stamp("hero_sit", 46, GROUND - 27, { frame: 0 }), stamp("camp_fire", 60, GROUND - 17, { frame: 1 }))
