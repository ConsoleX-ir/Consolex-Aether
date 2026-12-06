//! Pure backend logic with unit tests — no Tauri dependency so `cargo test` runs headless.
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::path::{Component, Path, PathBuf};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowState { pub x: i32, pub y: i32, pub width: u32, pub height: u32, pub maximized: bool }
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WindowPrefs { #[serde(default = "default_true")] pub minimize_to_tray: bool, #[serde(default)] pub always_on_top: bool, #[serde(default)] pub launch_at_startup: bool, #[serde(default)] pub start_minimized: bool }
impl Default for WindowPrefs { fn default() -> Self { WindowPrefs { minimize_to_tray: true, always_on_top: false, launch_at_startup: false, start_minimized: false } } }
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PersistedWindow { #[serde(default)] pub state: Option<WindowState>, #[serde(default)] pub prefs: WindowPrefs }
fn default_true() -> bool { true }

pub fn clamp_window_state(mut w: WindowState) -> WindowState {
    w.width = w.width.clamp(720, 10_000);
    w.height = w.height.clamp(480, 10_000);
    w.x = w.x.clamp(-8_000, 20_000);
    w.y = w.y.clamp(-8_000, 20_000);
    w
}

/// Strip anything that could escape the media directory or confuse Windows.
pub fn sanitize_file_name(name: &str) -> String {
    let stem = Path::new(name).file_name().and_then(|f| f.to_str()).unwrap_or("file");
    let cleaned: String = stem.chars().map(|c| match c {
        'a'..='z' | 'A'..='Z' | '0'..='9' | '.' | '-' | '_' | ' ' => c,
        _ => '_',
    }).collect();
    let cleaned = cleaned.trim().trim_matches('.').trim();
    if cleaned.is_empty() { "file".to_string() } else { cleaned.to_string() }
}

/// True when `child` stays inside `parent` after normalization. Guards delete_media.
pub fn is_within_dir(child: &Path, parent: &Path) -> bool {
    let normalize = |p: &Path| -> PathBuf {
        let mut out = PathBuf::new();
        for c in p.components() { match c { Component::ParentDir => { out.pop(); } Component::CurDir => {} other => out.push(other.as_os_str()) } }
        out
    };
    let (c, p) = (normalize(child), normalize(parent));
    c.starts_with(&p) && c != p
}

/// Settings envelopes must match what the frontend's parseImport() also enforces.
pub fn validate_settings_envelope(v: &Value) -> Result<(), String> {
    let obj = v.as_object().ok_or("Envelope must be a JSON object")?;
    if obj.get("app").and_then(|x| x.as_str()) != Some("aether") { return Err("Not an Aether file".into()); }
    if obj.get("kind").and_then(|x| x.as_str()) != Some("settings") { return Err("Wrong kind".into()); }
    if obj.get("version").and_then(|x| x.as_i64()) != Some(1) { return Err("Unsupported version".into()); }
    if !obj.get("settings").map(|x| x.is_object()).unwrap_or(false) { return Err("Missing settings object".into()); }
    Ok(())
}

pub fn unique_media_name(existing: &[String], base: &str) -> String {
    if !existing.contains(&base.to_string()) { return base.to_string(); }
    let p = Path::new(base);
    let (stem, ext) = (p.file_stem().and_then(|s| s.to_str()).unwrap_or("file"), p.extension().and_then(|e| e.to_str()).unwrap_or(""));
    for i in 2..10_000 {
        let cand = if ext.is_empty() { format!("{} ({})", stem, i) } else { format!("{} ({}).{}", stem, i, ext) };
        if !existing.contains(&cand) { return cand; }
    }
    base.to_string()
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    #[test] fn sanitize_strips_traversal_and_bad_chars() {
        assert_eq!(sanitize_file_name("../hi:there?.png"), "hi_there_.png");
        assert_eq!(sanitize_file_name("...."), "file");
        assert_eq!(sanitize_file_name("my photo.jpg"), "my photo.jpg");
    }
    #[test] fn clamp_enforces_minimums() {
        let w = clamp_window_state(WindowState { x: -99999, y: 0, width: 100, height: 100, maximized: false });
        assert_eq!(w.width, 720); assert_eq!(w.height, 480); assert_eq!(w.x, -8_000);
    }
    #[test] fn envelope_ok_and_rejects() {
        let ok = json!({"app":"aether","kind":"settings","version":1,"exportedAt":0,"settings":{}});
        assert!(validate_settings_envelope(&ok).is_ok());
        let bad = json!({"app":"other","kind":"settings","version":1,"settings":{}});
        assert!(validate_settings_envelope(&bad).is_err());
        let badv = json!({"app":"aether","kind":"settings","version":2,"settings":{}});
        assert!(validate_settings_envelope(&badv).is_err());
    }
    #[test] fn within_dir_blocks_escape() {
        let parent = Path::new("/data/media");
        assert!(is_within_dir(Path::new("/data/media/song.mp3"), parent));
        assert!(!is_within_dir(Path::new("/data/media/../secret.txt"), parent));
        assert!(!is_within_dir(Path::new("/data/media"), parent));
    }
    #[test] fn unique_name_collisions() {
        let existing = vec!["a.png".to_string(), "a (2).png".to_string()];
        assert_eq!(unique_media_name(&existing, "a.png"), "a (3).png");
        assert_eq!(unique_media_name(&existing, "b.png"), "b.png");
    }
    #[test] fn persisted_defaults_roundtrip() {
        let json = r#"{}"#;
        let p: PersistedWindow = serde_json::from_str(json).unwrap();
        assert!(p.prefs.minimize_to_tray);
        assert!(!p.prefs.always_on_top);
    }
}
