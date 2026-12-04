// Fim do descanso: sino suave de duas notas subindo (G5 → C6).
// Build: node ~/.claude/skills/chirp/bin/chirp.js build art/ding.cx.js --out art/out --mono
// Depois copie art/out/sfx/ding.wav para src-tauri/sounds/ding.wav (embutido no binário).
const bell = (freq, vol) =>
  tone({ wave: "fm", freq, fm: { ratio: 3.5, index: 2.2, decay: 0.35 }, dur: 0.05, env: [0.002, 0.25, 0.25, 1.1], vol });

sfx("ding", { vol: 0.32, fx: [reverb({ size: 0.5, mix: 0.18 })] },
  bell("G5", 0.8),
  tone({ wave: "sine", freq: "G4", dur: 0.05, env: [0.004, 0.3, 0.2, 0.8], vol: 0.25 }),
  at(0.16, bell("C6", 1), tone({ wave: "sine", freq: "C5", dur: 0.05, env: [0.004, 0.3, 0.2, 1.0], vol: 0.3 })))
