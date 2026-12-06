# Aether — Ultimate Windows Ambient Focus Workspace

Aether is a complete, offline-first Windows 10/11 desktop application built with
**Tauri 2 + Rust + React 19 + TypeScript + Vite + Tailwind CSS v4 + Motion + Zustand + Radix UI**.

It is a cinematic customizable sanctuary: a configurable clock, a full focus engine
(Pomodoro / Deep / Short / Long / Stopwatch / Custom), task management with drag-and-drop,
Markdown notes & journal, a 13-layer soundscape studio plus a local music player with ID3
metadata, an ambient background engine (gradients, images, videos, procedural scenes and ten
atmospheric effects), a free-form widget dashboard, local-only statistics, an extensive
customization studio, and deep Windows integration (tray, autostart, notifications,
global shortcuts, always-on-top, single instance, window-state persistence).

## Quick start (Windows)
```powershell
npm install
python tools/generate_assets.py   # creates CC0 backgrounds/audio/video/icons/refraction map
npm run typecheck                 # tsc --noEmit
npm test                          # vitest
npm run build                     # production frontend
cd src-tauri ; cargo test ; cd ..
npm run tauri build               # NSIS installer in src-tauri/target/release/bundle