pub mod clock;
mod commands;
pub mod mini;
pub mod power;
pub mod progression;
pub mod service;
pub mod storage;
pub mod timer;

use std::{thread, time::Duration};

use tauri::{Emitter, Manager};
use tauri_plugin_notification::NotificationExt;

/// Fim do descanso: sino gerado com chirp (art/ding.cx.js), embutido no binário.
#[cfg(windows)]
static DING_WAV: &[u8] = include_bytes!("../sounds/ding.wav");

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.show();
                let _ = window.set_focus();
            }
        }))
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            let state_path = app.path().app_local_data_dir()?.join("state.json");
            let service = service::AppTimerService::from_storage(
                clock::SystemClock,
                storage::JsonStorage::new(state_path),
            );
            let power_subscription = power::PowerSubscription::register();
            if power_subscription.is_err() {
                service.set_power_available(false)?;
            }
            app.manage(service);
            app.manage(mini::MiniState::default());
            spawn_checkpoint_worker(app.handle().clone())?;
            if let Ok((subscription, events)) = power_subscription {
                spawn_power_worker(app.handle().clone(), subscription, events)?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_timer_snapshot,
            commands::apply_timer_action,
            commands::resolve_close,
            mini::restore_main_window
        ])
        .on_window_event(|window, event| {
            let kind = match event {
                tauri::WindowEvent::CloseRequested { .. } => mini::WindowEventKind::CloseRequested,
                tauri::WindowEvent::Resized(_) => mini::WindowEventKind::Resized,
                tauri::WindowEvent::Focused(focused) => mini::WindowEventKind::Focused(*focused),
                tauri::WindowEvent::Destroyed => mini::WindowEventKind::Destroyed,
                _ => mini::WindowEventKind::Other,
            };
            let app = window.app_handle();
            match mini::route(window.label(), kind) {
                mini::MiniAction::CloseApp => {
                    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                    }
                    let service = window.state::<service::AppTimerService>();
                    if service.prepare_close().is_ok() {
                        let _ = window.destroy();
                    } else {
                        // O diálogo de falha fica na principal: traga-a de volta se minimizada.
                        let _ = mini::restore_main(app);
                        let _ = window.emit("close-save-failed", ());
                    }
                }
                mini::MiniAction::Sync => mini::sync(app),
                mini::MiniAction::Hide => mini::hide(app),
                mini::MiniAction::DestroyMini => mini::destroy(app),
                mini::MiniAction::RestoreMain => {
                    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
                        api.prevent_close();
                    }
                    let _ = mini::restore_main(app);
                }
                mini::MiniAction::Ignore => {}
            }
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

fn spawn_checkpoint_worker(app: tauri::AppHandle) -> std::io::Result<()> {
    thread::Builder::new()
        .name("timer-checkpoint".into())
        .spawn(move || {
            let mut previous_phase = app
                .state::<service::AppTimerService>()
                .snapshot()
                .ok()
                .map(|s| s.phase);
            loop {
                thread::sleep(Duration::from_secs(1));
                let service = app.state::<service::AppTimerService>();
                let _ = service.checkpoint();
                if let Ok(snapshot) = service.snapshot() {
                    if snapshot.phase == service::TimerPhase::BreakCompleted
                        && previous_phase == Some(service::TimerPhase::BreakRunning)
                        && snapshot.break_remaining_ms <= 0
                    {
                        notify_break_completed(&app);
                    }
                    previous_phase = Some(snapshot.phase);
                }
            }
        })?;
    Ok(())
}

fn notify_break_completed(app: &tauri::AppHandle) {
    play_ding();
    // Sem `.sound(...)` o toast do Windows fica silencioso; o ding acima é o único som.
    let _ = app
        .notification()
        .builder()
        .title("Descanso concluído")
        .body("Hora de voltar ao foco.")
        .show();
}

fn play_ding() {
    #[cfg(windows)]
    unsafe {
        use windows_sys::Win32::Media::Audio::{PlaySoundW, SND_ASYNC, SND_MEMORY, SND_NODEFAULT};
        // SND_ASYNC + SND_MEMORY exige que o buffer viva até o fim do som: é `static`.
        PlaySoundW(
            DING_WAV.as_ptr().cast(),
            std::ptr::null_mut(),
            SND_MEMORY | SND_ASYNC | SND_NODEFAULT,
        );
    }
}

fn spawn_power_worker(
    app: tauri::AppHandle,
    subscription: power::PowerSubscription,
    events: std::sync::mpsc::Receiver<power::PowerNotification>,
) -> std::io::Result<()> {
    thread::Builder::new()
        .name("power-events".into())
        .spawn(move || {
            let _subscription = subscription;
            for notification in events {
                let service = app.state::<service::AppTimerService>();
                match notification {
                    power::PowerNotification::Event(power::PowerEvent::Suspending { at_100ns }) => {
                        let _ = service.pause_for_suspend(at_100ns);
                    }
                    power::PowerNotification::Event(power::PowerEvent::Resumed) => {}
                    power::PowerNotification::ClockError(_) => {
                        let _ = service.set_power_available(false);
                    }
                }
            }
        })?;
    Ok(())
}
