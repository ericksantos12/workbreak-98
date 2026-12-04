import "98.css";
import "../App.css";
import { restoreMainWindow, type TimerActionType, type TimerSnapshot } from "../flowmodoro";
import { formatElapsedTime, formatRemainingTime } from "../formatTime";
import { useFlowmodoro } from "../useFlowmodoro";

export interface MiniButton {
  label: string;
  action: TimerActionType;
}

export interface MiniViewModel {
  label: "Foco" | "Descanso";
  time: string;
  buttons: MiniButton[];
}

/** O que a mini janela mostra em cada fase: timer + pausa/descanso. */
export function miniView(snapshot: TimerSnapshot | null): MiniViewModel {
  const phase = snapshot?.phase ?? "idle";
  const focus = formatElapsedTime(snapshot?.focusElapsedMs ?? 0);
  const remaining = formatRemainingTime(snapshot?.breakRemainingMs ?? 0);
  switch (phase) {
    case "focusRunning":
      return { label: "Foco", time: focus, buttons: [{ label: "Pausar", action: "pauseFocus" }, { label: "Descansar", action: "finishFocus" }] };
    case "focusPaused":
      return { label: "Foco", time: focus, buttons: [{ label: "Retomar", action: "resumeFocus" }, { label: "Descansar", action: "finishFocus" }] };
    case "breakReady":
      return { label: "Descanso", time: remaining, buttons: [{ label: "Iniciar descanso", action: "startBreak" }] };
    case "breakRunning":
      return { label: "Descanso", time: remaining, buttons: [{ label: "Pausar", action: "pauseBreak" }] };
    case "breakPaused":
      return { label: "Descanso", time: remaining, buttons: [{ label: "Retomar", action: "resumeBreak" }] };
    case "breakCompleted":
      return { label: "Foco", time: formatElapsedTime(0), buttons: [{ label: "Novo foco", action: "startFocus" }] };
    default:
      return { label: "Foco", time: focus, buttons: [{ label: "Iniciar foco", action: "startFocus" }] };
  }
}

interface MiniTimerViewProps {
  snapshot: TimerSnapshot | null;
  error: string | null;
  disabled: boolean;
  onAction(action: TimerActionType): void;
  onRestore(): void;
}

export function MiniTimerView({ snapshot, error, disabled, onAction, onRestore }: MiniTimerViewProps) {
  const view = miniView(snapshot);
  return (
    <main className="window mini-window" aria-label="WorkBreak 98 — mini timer">
      <div className="title-bar mini-title-bar" data-tauri-drag-region>
        <div className="title-bar-text" data-tauri-drag-region>
          <img src="/app-icon.png" width="12" height="12" alt="" draggable={false} data-tauri-drag-region />
          {view.label}
        </div>
        <div className="title-bar-controls">
          <button type="button" aria-label="Restore" title="Abrir a tela normal" onClick={onRestore} />
        </div>
      </div>
      <div className="window-body mini-body">
        <div
          className={`clock-face mini-clock${error ? " mini-clock-error" : ""}`}
          role="timer"
          aria-label={`${view.label}: ${view.time}`}
          title={error ? `Não foi possível acessar o cronômetro: ${error}` : undefined}
        >
          {view.time}
        </div>
        <div className="mini-actions">
          {view.buttons.map((button, index) => (
            <button
              key={button.action}
              type="button"
              className={index === 0 ? "default" : undefined}
              disabled={disabled}
              onClick={() => onAction(button.action)}
            >
              {button.label}
            </button>
          ))}
        </div>
      </div>
    </main>
  );
}

function MiniTimer() {
  const { snapshot, error, isLoading, isActionPending, act } = useFlowmodoro();
  return (
    <MiniTimerView
      snapshot={snapshot}
      error={error}
      disabled={isLoading || isActionPending || !snapshot}
      onAction={(action) => void act(action).catch(() => {
        // O controller expõe a falha em `error`.
      })}
      onRestore={() => void restoreMainWindow()}
    />
  );
}

export default MiniTimer;
