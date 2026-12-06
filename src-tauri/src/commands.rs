use crate::core::{self, PersistedWindow, WindowPrefs};
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Manager, Window};

fn state_path(app: &AppHandle) -> Result<PathBuf, String> {
    let dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir.join("window-state.json"))
}
fn load_persisted(app: &AppHandle) -> PersistedWindow {
    state_path(app).ok().and_then(|p| fs::read_to_string(p).ok())
        .and_then(|s| serde_json::from_str(&s).ok()).unwrap_or(PersistedWindow { state: None, prefs: WindowPrefs::default() })
}

#[tauri::command]
pub fn set_window_prefs(app: AppHandle, window: Window, prefs: WindowPrefs) -> Result<(), String> {
    let mut persisted = load_persisted(&app);
    persisted.prefs = prefs.clone();
    let path = state_path(&app)?;
    fs::write(path, serde_json::to_string_pretty(&persisted).map_err(|e| e.to_string())?)
        .map_err(|e| e.to_string())?;
    window.set_always_on_top(prefs.always_on_top).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn minimize_to_tray(window: Window) -> Result<(), String> { window.hide().map_err(|e| e.to_string()) }

#[tauri::command]
pub fn show_app(window: Window) -> Result<(), String> { window.show().map_err(|_| "".to_string())?; window.set_focus().map_err(|_| "".to_string()) }

#[tauri::command]
pub fn import_media(app: AppHandle, path: String, kind: String) -> Result<serde_json::Value, String> {
    if !["image", "video", "audio"].contains(&kind.as_str()) { return Err("Unsupported media kind".into()); }
    let src = PathBuf::from(&path);
    if !src.exists() { return Err("Source file not found".into()); }
    let max = 800 * 1024 * 1024;
    if src.metadata().map(|m| m.len()).unwrap_or(u64::MAX) > max { return Err("File too large (800 MB limit)".into()); }
    let media_dir = app.path().app_data_dir().map_err(|e| e.to_string())?.join("media");
    fs::create_dir_all(&media_dir).map_err(|e| e.to_string())?;
    let name = core::sanitize_file_name(src.file_name().and_then(|f| f.to_str()).unwrap_or("file"));
    let existing: Vec<String> = fs::read_dir(&media_dir).map_err(|e| e.to_string())?
        .filter_map(|e| e.ok()).filter_map(|e| e.file_name().into_string().ok()).collect();
    let unique = core::unique_media_name(&existing, &name);
    let dest = media_dir.join(&unique);
    fs::copy(&src, &dest).map_err(|e| e.to_string())?;
    Ok(serde_json::json!({ "path": dest.to_string_lossy(), "name": unique }))
}

#[tauri::command]
pub fn delete_media(app: AppHandle, path: String) -> Result<(), String> {
    let media_dir = app.path().app_data_dir().map_err(|e| e.to_string())?.join("media");
    let target = PathBuf::from(&path);
    if !core::is_within_dir(&target, &media_dir) { return Err("Refusing to delete outside the media directory".into()); }
    if target.exists() { fs::remove_file(&target).map_err(|e| e.to_string())?; }
    Ok(())
}

#[tauri::command]
pub fn export_settings(app: AppHandle, path: String, json: String) -> Result<bool, String> {
    if json.len() > 2_000_000 { return Err("Payload too large".into()); }
    let value: serde_json::Value = serde_json::from_str(&json).map_err(|_| "Invalid JSON")?;
    core::validate_settings_envelope(&value)?;
    fs::write(&path, json).map_err(|e| e.to_string())?;
    let _ = app;
    Ok(true)
}

#[tauri::command]
pub fn import_settings(app: AppHandle, path: String) -> Result<String, String> {
    let _ = app;
    let meta = fs::metadata(&path).map_err(|e| e.to_string())?;
    if meta.len() > 2_000_000 { return Err("File too large".into()); }
    let text = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let value: serde_json::Value = serde_json::from_str(&text).map_err(|_| "Invalid JSON")?;
    core::validate_settings_envelope(&value)?;
    Ok(text)
}
