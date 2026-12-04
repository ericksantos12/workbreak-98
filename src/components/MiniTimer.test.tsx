import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { TimerPhase, TimerSnapshot } from "../flowmodoro";
import { MiniTimerView, miniView } from "./MiniTimer";

vi.mock("@tauri-apps/api/core", () => ({ invoke: vi.fn(() => Promise.resolve()) }));

const base: TimerSnapshot = {
  revision: 3,
  phase: "idle",
  focusElapsedMs: 0,
  ratio: 3,
  breakEarnedMs: 0,
  breakRemainingMs: 0,
  breakElapsedMs: 0,
  persistenceStatus: "available",
  focusBlockMs: 0,
  progression: { level: 1, xpIntoLevel: 0, xpForNextLevel: 60, totalXp: 0, lastReward: null },
};

function at(phase: TimerPhase, extra: Partial<TimerSnapshot> = {}): TimerSnapshot {
  return { ...base, phase, focusElapsedMs: 24 * 60_000 + 13_000, breakRemainingMs: 7 * 60_000 + 500, breakElapsedMs: 60_000, ...extra };
}

describe("miniView", () => {
  it.each([
    ["focusRunning", "Foco", "00:24:13", [["Pausar", "pauseFocus"], ["Descansar", "finishFocus"]]],
    ["focusPaused", "Foco", "00:24:13", [["Retomar", "resumeFocus"], ["Descansar", "finishFocus"]]],
    ["breakReady", "Descanso", "00:07:01", [["Iniciar descanso", "startBreak"]]],
    ["breakRunning", "Descanso", "00:07:01", [["Pausar", "pauseBreak"]]],
    ["breakPaused", "Descanso", "00:07:01", [["Retomar", "resumeBreak"]]],
    ["breakCompleted", "Foco", "00:00:00", [["Novo foco", "startFocus"]]],
    ["idle", "Foco", "00:24:13", [["Iniciar foco", "startFocus"]]],
  ] as const)("%s shows %s %s with the right buttons", (phase, label, time, buttons) => {
    const view = miniView(at(phase));
    expect(view.label).toBe(label);
    expect(view.time).toBe(time);
    expect(view.buttons.map((b) => [b.label, b.action])).toEqual(buttons);
  });

  it("shows an idle focus clock before the first snapshot arrives", () => {
    expect(miniView(null)).toEqual({
      label: "Foco",
      time: "00:00:00",
      buttons: [{ label: "Iniciar foco", action: "startFocus" }],
    });
  });
});

describe("MiniTimerView", () => {
  const render = (props: Partial<Parameters<typeof MiniTimerView>[0]> = {}) =>
    renderToStaticMarkup(
      <MiniTimerView snapshot={at("focusRunning")} error={null} disabled={false} onAction={() => {}} onRestore={() => {}} {...props} />,
    );

  it("renders only the timer, the phase buttons and a restore control", () => {
    const html = render();
    expect(html).toContain("00:24:13");
    expect(html).toContain(">Pausar</button>");
    expect(html).toContain(">Descansar</button>");
    expect(html).toContain('aria-label="Restore"');
    expect(html.match(/<button/g)).toHaveLength(3);
  });

  it("disables the actions but keeps restore available while an action is pending", () => {
    const html = render({ disabled: true });
    expect(html.match(/disabled=""/g)).toHaveLength(2);
    expect(html).not.toMatch(/aria-label="Restore"[^>]*disabled/);
  });

  it("flags controller errors on the clock", () => {
    const html = render({ error: "offline" });
    expect(html).toContain("mini-clock-error");
    expect(html).toContain("offline");
  });
});
