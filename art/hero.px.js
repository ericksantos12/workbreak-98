// WorkBreak 98 hero: a small wandering mage (original art, loosely inspired by classic
// blue-hat wizard sprites). Palette: ENDESGA 32 (palette.px.js).
//
// Build: node .claude/skills/pxl/bin/pxl.js build art/hero.px.js --out art/out
// Then copy art/out/anims/hero_*.png to src/assets/hero/ (art/out is git-ignored).
//
// Pixel-art rules followed here: one light source (top-left), 2-4 shades per material,
// selective outline (selout) instead of flat black, no pillow shading, readable silhouette
// at 1x, and a 4-pose walk (contact, down, passing, up) with the body bobbing.
// Every anim uses the same canvas (22x26 + 1px outline = 24x28 per frame) and the feet
// rest on the same row, so the UI can swap poses without moving the hero.

include("palette.px.js")

const W = 22, H = 26

// Body facing right, 16x19: floppy hat with gold band, cape behind, staff with a gem.
sprite("_body", `
  ..BB............
  .Bbcb...........
  ..Bbcb..........
  ...Bbcbb......l.
  ...Bbbccb....lcl
  ..Bbbbbccb....c.
  ..oYYyyyyYo...o.
  BBBbbbbbbbbBB.t.
  ...nnddddd....t.
  ...nTsSsks....t.
  ...nTssssSd...t.
  ....dsssssd...t.
  ..vWWbccbbB..dt.
  .vWWbccbbbbBsst.
  .vWWbcbbbbbB..t.
  .vWoYyYYYYoB..T.
  .vWWbcbbbbbB..T.
  ..vWbcbbbbbbB.T.
  ...BBBBBBBBBB.T.`)

// Feet (one row under the hem): stand, contact (stride), passing.
sprite("_feet_stand", "....nT..nT......")
sprite("_feet_contact", "..nT.....nT.....")
sprite("_feet_pass", ".....nTT........")

const BX = 3, BY = 6 // body rows 6..24, feet on row 25
const body = (dy = 0) => stamp("_body", BX, BY + dy)
const feet = (name) => stamp(name, BX, BY + 19)
const blink = (dy = 0) => grid(BX + 8, BY + 9 + dy, "s")
// The cape's trailing edge flutters one pixel on the stride.
const flutter = (dy = 0) => grid(BX, BY + 13 + dy, "v\nv\n.")

anim("hero_idle", { w: W, h: H, selout: "k" },
  frame({ ms: 1800 }, body(), feet("_feet_stand")),
  frame({ ms: 160 }, body(), feet("_feet_stand"), blink()))

anim("hero_walk", { w: W, h: H, selout: "k", fps: 8 },
  frame(body(0), feet("_feet_contact")),              // contact
  frame(body(1), feet("_feet_contact"), flutter(1)),  // down
  frame(body(0), feet("_feet_pass")),                 // passing
  frame(body(-1), feet("_feet_pass"), flutter(-1)))   // up

// Sitting: the robe pools on the ground (two rows lower, no feet, hem spread wide).
const sit = () => [
  stamp("_body", BX, BY + 2),
  grid(BX, BY + 20, ".BBBBBBBBBBBBB"),
]

anim("hero_sit", { w: W, h: H, selout: "k" },
  frame({ ms: 2400 }, ...sit()),
  frame({ ms: 200 }, ...sit(), blink(2)))

// Dozing: sitting, eyes shut, a "z" drifting up.
const z = (x, y, big) => grid(x, y, big ? "wwww\n..w.\n.w..\nwwww" : "ww.\n.w.\n.ww")
anim("hero_sleep", { w: W, h: H, selout: "k", fps: 2 },
  frame(...sit(), blink(2), z(15, 6, false)),
  frame(...sit(), blink(2), z(16, 2, true)),
  frame(...sit(), blink(2), z(18, 0, true)))
