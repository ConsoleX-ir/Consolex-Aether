#!/usr/bin/env python3
"""Aether asset generator — creates CC0 backgrounds, audio, video, icons, refraction map.

Run from the project root:  python tools/generate_assets.py

Pure Python standard library always creates app icons + refraction map. Optional
extras, when installed, produce full media:
  * Pillow (PIL)          -> JPEG backgrounds
  * imageio-ffmpeg        -> OGG soundscapes + MP4 video (bundles an ffmpeg binary)

Nothing here downloads anything; all output is procedurally generated CC0.
"""
import math
import os
import random
import struct
import subprocess
import sys
import wave
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
ICONS = os.path.join(ROOT, "src-tauri", "icons")

try:
    from PIL import Image  # type: ignore
    HAVE_PIL = True
except Exception:
    HAVE_PIL = False

try:
    import imageio_ffmpeg  # type: ignore
    HAVE_FFMPEG = True
except Exception:
    HAVE_FFMPEG = False

SOUND_IDS = ["rain", "thunder", "forest", "birds", "ocean", "wind", "fireplace",
             "coffee", "library", "night", "white", "pink", "brown"]

BACKGROUNDS = {
    "obsidian-dunes": [(7, 9, 12), (20, 26, 33), (10, 13, 17)],
    "titanium-ridge": [(43, 51, 60), (26, 33, 41), (16, 21, 28)],
    "deep-water": [(18, 36, 46), (11, 22, 30), (6, 10, 14)],
    "ember-horizon": [(46, 32, 24), (29, 22, 16), (15, 12, 10)],
    "night-field": [(23, 33, 26), (14, 21, 17), (7, 10, 8)],
}


# ----------------------------- pure-python PNG -----------------------------
def _chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def png_bytes(width: int, height: int, pixel) -> bytes:
    raw = bytearray()
    for y in range(height):
        raw.append(0)
        for x in range(width):
            raw += bytes(pixel(x, y, width, height))
    out = b"\x89PNG\r\n\x1a\n"
    out += _chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0))
    out += _chunk(b"IDAT", zlib.compress(bytes(raw), 9))
    out += _chunk(b"IEND", b"")
    return out


def write_png(path: str, width: int, height: int, pixel) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png_bytes(width, height, pixel))


def _clamp8(v: float) -> int:
    return max(0, min(255, int(round(v))))


def icon_pixel(accent=(127, 180, 201), bg=(7, 9, 12)):
    def px(x, y, w, h):
        nx = (x + 0.5) / w * 2 - 1
        ny = (y + 0.5) / h * 2 - 1
        r = min(w, h) * 0.5
        # rounded-square mask
        d = max(abs(nx), abs(ny))
        corner = math.hypot(max(abs(nx) - 0.72, 0), max(abs(ny) - 0.72, 0))
        inside = d <= 0.98 and corner <= 0.28
        if not inside:
            return (0, 0, 0, 0)
        # soft radial glow + accent orb
        dist = math.hypot(nx, ny)
        glow = max(0.0, 1.0 - dist / 1.1)
        base = [_clamp8(bg[0] + 18 * glow), _clamp8(bg[1] + 22 * glow), _clamp8(bg[2] + 28 * glow), 255]
        orb = max(0.0, 1.0 - dist / 0.62)
        orb = orb * orb * (3 - 2 * orb)  # smoothstep
        for i in range(3):
            base[i] = _clamp8(base[i] * (1 - orb) + accent[i] * orb)
        # subtle top highlight
        if ny < -0.55:
            k = (-ny - 0.55) * 0.35
            base = [_clamp8(base[0] + 255 * k * 0.4), _clamp8(base[1] + 255 * k * 0.4), _clamp8(base[2] + 255 * k * 0.4), 255]
        return tuple(base)
    return px


def write_ico(path: str, pngs: list) -> None:
    # pngs: list of (size, png_bytes); ICO with embedded PNGs (Vista+ / `ico` crate compatible)
    count = len(pngs)
    header = struct.pack("<HHH", 0, 1, count)
    entries = b""
    data = b""
    offset = 6 + 16 * count
    for size, blob in pngs:
        dim = 0 if size >= 256 else size
        entries += struct.pack("<BBBBHHII", dim, dim, 0, 0, 1, 32, len(blob), offset)
        data += blob
        offset += len(blob)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(header + entries + data)


def refraction_pixel(x, y, w, h):
    # deterministic smooth noise map for SVG displacement
    v = math.sin(x * 0.11) * 0.5 + math.sin(y * 0.13 + 1.7) * 0.5
    n = math.sin(x * 0.037 + math.sin(y * 0.051)) * 0.5 + 0.5
    g = _clamp8(128 + 60 * v)
    r = _clamp8(128 + 60 * n)
    return (r, g, 128, 255)


# ----------------------------- audio synthesis -----------------------------
def _white(rng):
    return rng.uniform(-1.0, 1.0)


def synth_wav(path: str, sound: str, seconds: float = 4.0, rate: int = 22050) -> None:
    rng = random.Random(zlib.crc32(sound.encode("utf-8")))
    n = int(seconds * rate)
    samples = []
    pink_prev = 0.0
    brown = 0.0
    lp = 0.0
    phase = 0.0
    for i in range(n):
        t = i / rate
        w = _white(rng)
        pink_prev = 0.98 * pink_prev + 0.02 * w
        pink = (pink_prev + w * 0.3) * 1.2
        brown = max(-1.0, min(1.0, brown + 0.02 * w))
        lp += 0.12 * (w - lp)  # low-passed noise
        env = 1.0
        val = 0.0
        if sound == "white":
            val = w * 0.35
        elif sound == "pink":
            val = pink * 0.5
        elif sound == "brown":
            val = brown * 0.9
        elif sound == "rain":
            val = lp * 0.9 + w * 0.18
            env = 0.85 + 0.15 * math.sin(2 * math.pi * 0.7 * t)
        elif sound == "thunder":
            rumble = brown * 0.8 + lp * 0.4
            burst = 1.0 if (i % int(rate * 1.7)) < int(rate * 0.5) else 0.25
            val = rumble * burst * 1.1
        elif sound == "ocean":
            env = 0.55 + 0.45 * (0.5 + 0.5 * math.sin(2 * math.pi * t / 4.0))
            val = lp * 1.1 * env + brown * 0.2 * env
        elif sound == "wind":
            env = 0.5 + 0.5 * (0.5 + 0.5 * math.sin(2 * math.pi * t / 3.0 + 0.8))
            val = lp * 1.2 * env + w * 0.05 * env
        elif sound == "fireplace":
            val = brown * 0.4 + w * 0.12
            if rng.random() < 0.002:  # crackle
                val += rng.choice([-1.0, 1.0]) * rng.uniform(0.4, 0.9)
        elif sound == "forest":
            val = lp * 0.5 + brown * 0.15
            if rng.random() < 0.0008:
                val += math.sin(2 * math.pi * 2200 * (i % 64) / 64.0) * 0.5  # leaf chirp
        elif sound == "birds":
            val = lp * 0.25
            cyc = t % 1.6
            if 0.0 < cyc < 0.18:
                f = 1800 + 900 * math.sin(cyc * 60)
                val += math.sin(2 * math.pi * f * cyc) * 0.45 * (1 - cyc / 0.18)
            elif 0.4 < cyc < 0.5:
                val += math.sin(2 * math.pi * 2400 * (cyc - 0.4) * 10) * 0.3
        elif sound == "coffee":
            val = lp * 0.5 + brown * 0.12 + math.sin(2 * math.pi * 120 * t) * 0.02
            if rng.random() < 0.0015:
                val += rng.uniform(-0.5, 0.5)
        elif sound == "library":
            val = lp * 0.35 + brown * 0.1
        elif sound == "night":
            val = lp * 0.4 + brown * 0.2 + math.sin(2 * math.pi * 55 * t) * 0.03
            cyc = t % 2.3
            if 1.8 < cyc < 1.95:
                val += math.sin(2 * math.pi * 3200 * (cyc - 1.8) * 6.6) * 0.25
        else:
            val = lp * 0.5
        samples.append(max(-1.0, min(1.0, val * env)))
    # normalize
    peak = max(1e-6, max(abs(s) for s in samples))
    gain = 0.72 / peak
    pcm = b"".join(struct.pack("<h", int(s * gain * 32767)) for s in samples)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm)


def synth_chime_wav(path: str, rate: int = 22050) -> None:
    n = int(0.6 * rate)
    frames = b"".join(
        struct.pack("<h", int(0.5 * math.exp(-3.5 * (i / rate)) * math.sin(2 * math.pi * 880 * i / rate) * 32767))
        for i in range(n)
    )
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(frames)


def ffmpeg_exe():
    if not HAVE_FFMPEG:
        return None
    try:
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return None


def run_ffmpeg(args) -> bool:
    exe = ffmpeg_exe()
    if not exe:
        return False
    try:
        subprocess.run([exe, "-y", *args], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return True
    except Exception:
        return False


# ----------------------------- backgrounds -----------------------------
def make_background(path: str, colors, size=(1280, 800)) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    if HAVE_PIL:
        w, h = size
        img = Image.new("RGB", (w, h))
        top, mid, bot = colors
        px = img.load()
        for y in range(h):
            t = y / max(1, h - 1)
            if t < 0.5:
                k = t * 2
                a, b = top, mid
            else:
                k = (t - 0.5) * 2
                a, b = mid, bot
            row = tuple(int(a[i] * (1 - k) + b[i] * k) for i in range(3))
            for x in range(w):
                # gentle radial lift toward center-top
                dx = (x / w - 0.5) * 0.35
                dy = (y / h) * 0.25
                lift = max(0.0, 1.0 - math.hypot(dx, dy))
                px[x, y] = tuple(min(255, int(row[i] + (26 - row[i]) * 0.18 * lift)) for i in range(3))
        img.save(path, "JPEG", quality=90)
    else:
        print("  (Pillow not installed — skipping JPEG background %s)" % os.path.basename(path))


def main() -> int:
    os.makedirs(PUBLIC, exist_ok=True)
    os.makedirs(ICONS, exist_ok=True)
    print("Aether asset generator")
    print("  Pillow: %s   ffmpeg: %s" % (HAVE_PIL, bool(ffmpeg_exe())))

    # --- app icons (pure python, always) ---
    px = icon_pixel()
    sizes = [32, 128, 256]
    blobs = []
    for s in sizes:
        blob = png_bytes(s, s, px)
        blobs.append((s, blob))
    write_png(os.path.join(ICONS, "32x32.png"), 32, 32, px)
    write_png(os.path.join(ICONS, "128x128.png"), 128, 128, px)
    write_png(os.path.join(ICONS, "128x128@2x.png"), 256, 256, px)
    write_png(os.path.join(ICONS, "icon.png"), 512, 512, px)
    write_ico(os.path.join(ICONS, "icon.ico"), blobs + [(256, png_bytes(256, 256, px))])
    print("icons -> src-tauri/icons")

    # --- refraction map (pure python, always) ---
    write_png(os.path.join(PUBLIC, "refraction-map.png"), 256, 256, refraction_pixel)
    print("refraction-map.png -> public")

    # --- JPEG backgrounds (Pillow optional) ---
    bg_dir = os.path.join(PUBLIC, "backgrounds")
    for name, colors in BACKGROUNDS.items():
        make_background(os.path.join(bg_dir, name + ".jpg"), colors)
    if HAVE_PIL:
        print("backgrounds -> public/backgrounds")

    # --- audio (pure-python synthesis + optional ffmpeg -> ogg) ---
    audio_dir = os.path.join(PUBLIC, "audio")
    tmp_dir = os.path.join(ROOT, ".asset-tmp")
    os.makedirs(audio_dir, exist_ok=True)
    if ffmpeg_exe():
        os.makedirs(tmp_dir, exist_ok=True)
        for sid in SOUND_IDS:
            wav = os.path.join(tmp_dir, sid + ".wav")
            synth_wav(wav, sid)
            out = os.path.join(audio_dir, sid + ".ogg")
            if run_ffmpeg(["-i", wav, "-c:a", "libvorbis", "-q:a", "4", out]):
                os.remove(wav)
        chime_wav = os.path.join(tmp_dir, "chime.wav")
        synth_chime_wav(chime_wav)
        if run_ffmpeg(["-i", chime_wav, "-c:a", "libvorbis", "-q:a", "4", os.path.join(audio_dir, "chime.ogg")]):
            os.remove(chime_wav)
        print("audio -> public/audio (synthesized CC0 ogg)")
        # --- procedural video ---
        vid_dir = os.path.join(PUBLIC, "video")
        os.makedirs(vid_dir, exist_ok=True)
        out = os.path.join(vid_dir, "aurora-flow.mp4")
        if run_ffmpeg(["-f", "lavfi", "-i",
                       "gradients=size=640x360:duration=8:speed=0.04:c0=0x070b0e:c1=0x14232a:c2=0x0e1a20:nb_colors=3",
                       "-pix_fmt", "yuv420p", "-movflags", "+faststart", out]):
            print("video -> public/video/aurora-flow.mp4")
        try:
            for f in os.listdir(tmp_dir):
                os.remove(os.path.join(tmp_dir, f))
            os.rmdir(tmp_dir)
        except OSError:
            pass
    else:
        print("  (imageio-ffmpeg not installed — skipping OGG audio + MP4 video; app still runs)")

    credits = os.path.join(ROOT, "ASSET_CREDITS.md")
    with open(credits, "w", encoding="utf-8") as f:
        f.write(
            "# Asset credits\n\n"
            "All bundled media in `public/` is procedurally generated by "
            "`tools/generate_assets.py` and dedicated to the public domain (CC0 1.0).\n"
            "No third-party copyrighted material is included.\n"
        )
    print("ASSET_CREDITS.md written")
    return 0


if __name__ == "__main__":
    sys.exit(main())
