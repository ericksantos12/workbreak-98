//! Mini janela do timer: visível se, e somente se, a janela principal estiver minimizada.

use std::sync::atomic::{AtomicBool, Ordering};

use tauri::{AppHandle, Manager, PhysicalPosition, Runtime, WebviewWindow};

pub const MAIN_LABEL: &str = "main";
pub const MINI_LABEL: &str = "mini";

/// Margem, em pixels lógicos, entre a mini janela e a borda da área de trabalho.
const MARGIN_LOGICAL: f64 = 16.0;
/// Tamanho lógico da mini janela; mantenha igual ao de `tauri.conf.json`.
const SIZE_LOGICAL: (f64, f64) = (248.0, 92.0);

/// Eventos de janela que importam para a mini janela.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum WindowEventKind {
    CloseRequested,
    Resized,
    Focused(bool),
    Destroyed,
    Other,
}

/// O que fazer diante de um evento, decidido pelo label da janela que o recebeu.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum MiniAction {
    /// Fechamento seguro da principal (fluxo existente).
    CloseApp,
    /// Mostrar a mini se a principal estiver minimizada, senão escondê-la.
    Sync,
    Hide,
    /// A principal foi destruída: destruir a mini para o processo encerrar.
    DestroyMini,
    /// Alt+F4 na mini: não fecha o app, volta para a tela normal.
    RestoreMain,
    Ignore,
}

pub fn route(label: &str, event: WindowEventKind) -> MiniAction {
    match (label, event) {
        (MAIN_LABEL, WindowEventKind::CloseRequested) => MiniAction::CloseApp,
        // Minimizar (pelo app, pela barra de tarefas ou Win+M) e restaurar chegam como Resized.
        (MAIN_LABEL, WindowEventKind::Resized) => MiniAction::Sync,
        (MAIN_LABEL, WindowEventKind::Focused(true)) => MiniAction::Hide,
        (MAIN_LABEL, WindowEventKind::Destroyed) => MiniAction::DestroyMini,
        (MINI_LABEL, WindowEventKind::CloseRequested) => MiniAction::RestoreMain,
        _ => MiniAction::Ignore,
    }
}

/// Lembra se a mini janela já foi posicionada nesta execução; depois disso
/// respeitamos onde o usuário a arrastou.
#[derive(Default)]
pub struct MiniState {
    placed: AtomicBool,
}

pub fn mini_should_show(main_minimized: bool) -> bool {
    main_minimized
}

/// Canto inferior direito de uma área de trabalho, em pixels físicos.
pub fn bottom_right(
    area_position: (i32, i32),
    area_size: (u32, u32),
    window_size: (u32, u32),
    margin: i32,
) -> (i32, i32) {
    let x = area_position.0 + area_size.0 as i32 - window_size.0 as i32 - margin;
    let y = area_position.1 + area_size.1 as i32 - window_size.1 as i32 - margin;
    (x.max(area_position.0), y.max(area_position.1))
}

/// Mostra ou esconde a mini janela de acordo com o estado da principal.
pub fn sync<R: Runtime>(app: &AppHandle<R>) {
    let (Some(main), Some(mini)) = (
        app.get_webview_window(MAIN_LABEL),
        app.get_webview_window(MINI_LABEL),
    ) else {
        return;
    };
    let minimized = main.is_minimized().unwrap_or(false);
    if mini_should_show(minimized) {
        show(app, &main, &mini);
    } else {
        set_visible(&mini, false);
    }
}

pub fn hide<R: Runtime>(app: &AppHandle<R>) {
    if let Some(mini) = app.get_webview_window(MINI_LABEL) {
        set_visible(&mini, false);
    }
}

pub fn destroy<R: Runtime>(app: &AppHandle<R>) {
    if let Some(mini) = app.get_webview_window(MINI_LABEL) {
        let _ = mini.destroy();
    }
}

/// Restaura a janela principal e esconde a mini.
pub fn restore_main<R: Runtime>(app: &AppHandle<R>) -> tauri::Result<()> {
    hide(app);
    if let Some(main) = app.get_webview_window(MAIN_LABEL) {
        main.unminimize()?;
        main.show()?;
        main.set_focus()?;
    }
    Ok(())
}

/// Chamado pelo botão de restaurar da mini janela.
#[tauri::command]
pub fn restore_main_window(app: AppHandle) -> Result<(), String> {
    restore_main(&app).map_err(|error| error.to_string())
}

fn show<R: Runtime>(app: &AppHandle<R>, main: &WebviewWindow<R>, mini: &WebviewWindow<R>) {
    let state = app.state::<MiniState>();
    if !state.placed.load(Ordering::SeqCst) && place(main, mini) {
        state.placed.store(true, Ordering::SeqCst);
    }
    set_visible(mini, true);
}

/// No Windows, `show()` do tao usa `SW_SHOW` e ativaria a mini, tirando o foco do app
/// para o qual o usuário acabou de ir. Mostramos com `SW_SHOWNOACTIVATE`; esconder também
/// passa por aqui para não depender das flags internas do tao, que não viram o show.
#[cfg(windows)]
fn set_visible<R: Runtime>(mini: &WebviewWindow<R>, visible: bool) {
    use windows_sys::Win32::UI::WindowsAndMessaging::{ShowWindow, SW_HIDE, SW_SHOWNOACTIVATE};
    let Ok(hwnd) = mini.hwnd() else { return };
    let command = if visible { SW_SHOWNOACTIVATE } else { SW_HIDE };
    unsafe {
        ShowWindow(hwnd.0 as _, command);
    }
}

#[cfg(not(windows))]
fn set_visible<R: Runtime>(mini: &WebviewWindow<R>, visible: bool) {
    let _ = if visible { mini.show() } else { mini.hide() };
}

fn place<R: Runtime>(main: &WebviewWindow<R>, mini: &WebviewWindow<R>) -> bool {
    // Para janela minimizada, o Windows usa o retângulo de antes da minimização.
    let monitor = main
        .current_monitor()
        .ok()
        .flatten()
        .or_else(|| main.primary_monitor().ok().flatten());
    let Some(monitor) = monitor else {
        return false;
    };
    // Tamanho pela escala do monitor de destino: a mini ainda pode estar na DPI de
    // outro monitor e seria redimensionada depois de posicionada.
    let scale = monitor.scale_factor();
    let size = (
        (SIZE_LOGICAL.0 * scale).round() as u32,
        (SIZE_LOGICAL.1 * scale).round() as u32,
    );
    let area = monitor.work_area();
    let margin = (MARGIN_LOGICAL * scale).round() as i32;
    let (x, y) = bottom_right(
        (area.position.x, area.position.y),
        (area.size.width, area.size.height),
        size,
        margin,
    );
    mini.set_position(PhysicalPosition::new(x, y)).is_ok()
}

#[cfg(test)]
mod tests {
    use super::{
        bottom_right, mini_should_show, route, MiniAction, WindowEventKind, MAIN_LABEL, MINI_LABEL,
    };

    #[test]
    fn routes_window_events_by_label() {
        use MiniAction::*;
        use WindowEventKind as E;
        let cases = [
            (MAIN_LABEL, E::CloseRequested, CloseApp),
            (MAIN_LABEL, E::Resized, Sync),
            (MAIN_LABEL, E::Focused(true), Hide),
            (MAIN_LABEL, E::Focused(false), Ignore),
            (MAIN_LABEL, E::Destroyed, DestroyMini),
            (MAIN_LABEL, E::Other, Ignore),
            (MINI_LABEL, E::CloseRequested, RestoreMain),
            (MINI_LABEL, E::Resized, Ignore),
            (MINI_LABEL, E::Focused(true), Ignore),
            (MINI_LABEL, E::Destroyed, Ignore),
            ("other", E::CloseRequested, Ignore),
        ];
        for (label, event, expected) in cases {
            assert_eq!(route(label, event), expected, "{label} {event:?}");
        }
    }

    #[test]
    fn mini_is_shown_only_while_main_is_minimized() {
        assert!(mini_should_show(true));
        assert!(!mini_should_show(false));
    }

    #[test]
    fn places_window_in_bottom_right_of_work_area() {
        // 1920x1080 com barra de tarefas de 48 px, escala 1.0.
        assert_eq!(
            bottom_right((0, 0), (1920, 1032), (248, 92), 16),
            (1656, 924)
        );
    }

    #[test]
    fn places_window_on_scaled_monitor() {
        // Escala 1.5: janela 372x138 físicos, margem 24 físicos.
        assert_eq!(
            bottom_right((0, 0), (2560, 1392), (372, 138), 24),
            (2164, 1230)
        );
    }

    #[test]
    fn places_window_on_secondary_monitor_with_negative_origin() {
        assert_eq!(
            bottom_right((-1920, -200), (1920, 1040), (248, 92), 16),
            (-264, 732)
        );
    }

    #[test]
    fn keeps_window_inside_tiny_work_area() {
        assert_eq!(bottom_right((10, 20), (100, 50), (248, 92), 16), (10, 20));
    }
}
