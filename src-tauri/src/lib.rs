mod commands;
mod core;

use core::PersistedWindow;
use tauri::{Emitter, Manager, WebviewWindow};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri::menu::{Menu, MenuItem};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use std::sync::atomic::{AtomicBool, Ordering};

struct AppFlags { quitting: AtomicBool }

fn persist_bounds(window: &WebviewWindow) {
    let app = window.app_handle();
    let Ok(dir) = app.path().app_config_dir() else { return };
    let _ = std::fs::create_dir_all(&dir);
    let path = dir.join("window-state.json");
    let mut persisted: PersistedWindow = std::fs::read_to_string(&path).ok()
        .and_then(|s| serde_json::from_str(&s).ok())
        .unwrap_or(PersistedWindow { state: None, prefs: Default::default() });
    if let (Ok(pos), Ok(size), Ok(maximized)) = (window.outer_position(), window.outer_size(), window.is_maximized()) {
        persisted.state = Some(crate::core::clamp_window_state(crate::core::WindowState {
            x: pos.x, y: pos.y, width: size.width, height: size.height, maximized,
        }));
        let _ = std::fs::write(path, serde_json::to_string_pretty(&persisted).unwrap_or_default());
    }
}

pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(w) = app.get_webview_window("main") { let _ = w.show(); let _ = w.set_focus(); }
        }))
        .plugin(tauri_plugin_autostart::init(tauri_plugin_autostart::MacosLauncher::LaunchAgent, None))
        .plugin(tauri_plugin_notification::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, shortcut, event| {
                    if event.state() != ShortcutState::Pressed { return; }
                    let ctrl_shift = Modifiers::CONTROL | Modifiers::SHIFT;
                    let action = if shortcut.matches(ctrl_shift, Code::KeyF) { "toggle-focus" }
                        else if shortcut.matches(ctrl_shift, Code::KeyM) { "toggle-mute" }
                        else if shortcut.matches(ctrl_shift, Code::KeyA) {
                            if let Some(w) = app.get_webview_window("main") {
                                if w.is_visible().unwrap_or(true) { let _ = w.hide(); } else { let _ = w.show(); let _ = w.set_focus(); }
                            }
                            return;
                        } else { return; };
                    let _ = app.emit("aether://shortcut", action);
                })
                .build(),
        )
        .manage(AppFlags { quitting: AtomicBool::new(false) })
        .setup(|app| {
            let handle = app.handle().clone();
            // Restore window geometry + prefs
            let dir = handle.path().app_config_dir().ok();
            let persisted: PersistedWindow = dir.as_ref().map(|d| d.join("window-state.json"))
                .and_then(|p| std::fs::read_to_string(p).ok())
                .and_then(|s| serde_json::from_str(&s).ok())
                .unwrap_or(PersistedWindow { state: None, prefs: Default::default() });
            if let Some(w) = app.get_webview_window("main") {
                if let Some(st) = persisted.state {
                    let st = crate::core::clamp_window_state(st);
                    let _ = w.set_position(tauri::PhysicalPosition::new(st.x, st.y));
                    let _ = w.set_size(tauri::PhysicalSize::new(st.width, st.height));
                    if st.maximized { let _ = w.maximize(); }
                }
                let _ = w.set_always_on_top(persisted.prefs.always_on_top);
                if persisted.prefs.start_minimized { let _ = w.hide(); }
            }
            // Register global shortcuts (may fail if another app owns them — non-fatal)
            let ctrl_shift = Modifiers::CONTROL | Modifiers::SHIFT;
            for key in [Code::KeyF, Code::KeyM, Code::KeyA] {
                let _ = app.global_shortcut().register(Shortcut::new(Some(ctrl_shift), key));
            }
            // Tray
            let show = MenuItem::with_id(app, "show", "Show Aether", true, None::<&str>)?;
            let toggle = MenuItem::with_id(app, "toggle", "Toggle Focus Session", true, None::<&str>)?;
            let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
            let menu = Menu::with_items(app, &[&show, &toggle, &quit])?;
            TrayIconBuilder::with_id("main-tray")
                .tooltip("Aether — ambient focus workspace")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(move |app, event| match event.id.as_ref() {
                    "show" => { if let Some(w) = app.get_webview_window("main") { let _ = w.show(); let _ = w.set_focus(); } }
                    "toggle" => { let _ = app.emit("aether://shortcut", "toggle-focus"); }
                    "quit" => {
                        if let Some(flags) = app.try_state::<AppFlags>() { flags.quitting.store(true, Ordering::SeqCst); }
                        app.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = event {
                        let app = tray.app_handle();
                        if let Some(w) = app.get_webview_window("main") { let _ = w.show(); let _ = w.set_focus(); }
                    }
                })
                .build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            match event {
                tauri::WindowEvent::Moved(_) | tauri::WindowEvent::Resized(_) => {
                    if let Some(w) = window.get_webview_window("main") { persist_bounds(&w); }
                }
                tauri::WindowEvent::CloseRequested { api, .. } => {
                    let app = window.app_handle();
                    let quitting = app.state::<AppFlags>().quitting.load(Ordering::SeqCst);
                    let dir = app.path().app_config_dir().ok();
                    let prefs: PersistedWindow = dir.map(|d| d.join("window-state.json"))
                        .and_then(|p| std::fs::read_to_string(p).ok())
                        .and_then(|s| serde_json::from_str(&s).ok())
                        .unwrap_or(PersistedWindow { state: None, prefs: Default::default() });
                    if !quitting && prefs.prefs.minimize_to_tray {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                }
                _ => {}
            }
        })
        .invoke_handler(tauri::generate_handler![
            commands::set_window_prefs, commands::minimize_to_tray, commands::show_app,
            commands::import_media, commands::delete_media,
            commands::export_settings, commands::import_settings
        ])
        .run(tauri::generate_context!())
        .expect("error while running Aether");
}
