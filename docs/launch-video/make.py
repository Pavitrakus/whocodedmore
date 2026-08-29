#!/usr/bin/env python3
"""whocodedmore launch video. Real product, original score, no stock VO."""

from __future__ import annotations

import math
import os
import random
import struct
import subprocess
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path("/tmp/wcm-launch")
ASSETS = Path(__file__).resolve().parent / "assets"
REPO_STILLS = Path(__file__).resolve().parents[1] / "media"
W, H, FPS = 1920, 1080, 30
DURATION = 48.0
NFRAMES = int(DURATION * FPS)

MINT = (61, 255, 181)
WATER = (77, 163, 255)
TOKENS = (255, 159, 28)
WHITE = (245, 245, 245)
MUTED = (139, 139, 139)
LINE = (28, 28, 28)
BG = (0, 0, 0)

random.seed(7)
np.random.seed(7)


def font(name: str, size: int) -> ImageFont.FreeTypeFont:
    candidates = [
        ASSETS / name,
        ROOT / "fonts" / "plex" / name,
        Path("/tmp/wcm-launch/fonts/plex") / name,
    ]
    for p in candidates:
        if p.exists():
            return ImageFont.truetype(str(p), size)
    fallbacks = {
        "sans": "/usr/share/fonts/truetype/macos/Inter-SemiBold.ttf",
        "reg": "/usr/share/fonts/truetype/macos/Inter-Regular.ttf",
        "mono": "/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf",
    }
    key = "mono" if "Mono" in name else ("reg" if "Regular" in name else "sans")
    return ImageFont.truetype(fallbacks[key], size)


F_HERO = None
F_SUB = None
F_EYE = None
F_MONO = None
F_MONO_LG = None
F_MED = None


def load_fonts() -> None:
    global F_HERO, F_SUB, F_EYE, F_MONO, F_MONO_LG, F_MED
    F_HERO = font("IBMPlexSans-SemiBold.otf", 92)
    F_SUB = font("IBMPlexSans-Regular.otf", 28)
    F_MED = font("IBMPlexSans-Medium.otf", 40)
    F_EYE = font("IBMPlexMono-Medium.otf", 15)
    F_MONO = font("IBMPlexMono-Regular.otf", 26)
    F_MONO_LG = font("IBMPlexMono-Medium.otf", 36)


def clamp(v: float, a: float = 0.0, b: float = 1.0) -> float:
    return a if v < a else b if v > b else v


def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t


def ease_out(t: float) -> float:
    t = clamp(t)
    return 1 - (1 - t) ** 3


def ease_in_out(t: float) -> float:
    t = clamp(t)
    return 4 * t * t * t if t < 0.5 else 1 - (-2 * t + 2) ** 3 / 2


def ease_out_back(t: float) -> float:
    t = clamp(t)
    c = 1.20158
    return 1 + c * (t - 1) ** 3 + (c + 1) * (t - 1) ** 2


def flood_key(im: Image.Image, thresh: int = 22) -> Image.Image:
    """Knock out edge-connected black so photoreal stickers keep glass/fire cores."""
    a = np.array(im.convert("RGBA"))
    h, w = a.shape[:2]
    mx = a[:, :, :3].max(axis=2)
    dark = mx < thresh
    vis = np.zeros((h, w), dtype=bool)
    stack = []
    for x in range(0, w, 2):
        stack.append((0, x))
        stack.append((h - 1, x))
    for y in range(0, h, 2):
        stack.append((y, 0))
        stack.append((y, w - 1))
    while stack:
        y, x = stack.pop()
        if y < 0 or y >= h or x < 0 or x >= w or vis[y, x] or not dark[y, x]:
            continue
        vis[y, x] = True
        stack.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    alpha = a[:, :, 3].astype(np.float32)
    alpha[vis] = 0
    # feather leftover near-black that touches keyed area
    kernel = np.ones((3, 3), dtype=np.uint8)
    # cheap dilate
    vis_d = vis.copy()
    vis_d[1:, :] |= vis[:-1, :]
    vis_d[:-1, :] |= vis[1:, :]
    vis_d[:, 1:] |= vis[:, :-1]
    vis_d[:, :-1] |= vis[:, 1:]
    edge = vis_d & ~vis
    alpha[edge] *= 0.25
    near = (mx < thresh + 18) & (~vis)
    alpha[near] *= np.clip((mx[near] - thresh) / 18.0, 0, 1)
    a[:, :, 3] = np.clip(alpha, 0, 255).astype(np.uint8)
    out = Image.fromarray(a, "RGBA")
    bbox = out.getbbox()
    if bbox:
        x0, y0, x1, y1 = bbox
        pad = 6
        out = out.crop(
            (max(0, x0 - pad), max(0, y0 - pad), min(out.width, x1 + pad), min(out.height, y1 + pad))
        )
    return out


def load_rgba(path: Path) -> Image.Image:
    return flood_key(Image.open(path).convert("RGBA"))


def sticker(name: str) -> Image.Image:
    # prefer the real brand marks (already keyed) for the glass
    if name in ("glass-hero.png", "glass-mark.png"):
        brand = {
            "glass-hero.png": Path("/workspace/web/public/logo.png"),
            "glass-mark.png": Path("/workspace/web/public/logo-mark.png"),
        }[name]
        if brand.exists():
            return flood_key(Image.open(brand).convert("RGBA"), thresh=16)
    for folder in (ASSETS, ROOT / "stickers"):
        p = folder / name
        if p.exists():
            return load_rgba(p)
    return Image.new("RGBA", (8, 8), (0, 0, 0, 0))


def fit_cover(im: Image.Image, tw: int, th: int) -> Image.Image:
    scale = max(tw / im.width, th / im.height)
    nw, nh = max(1, int(im.width * scale)), max(1, int(im.height * scale))
    return im.resize((nw, nh), Image.Resampling.LANCZOS)


def kenburns(
    src: Image.Image,
    t: float,
    z0: float = 1.0,
    z1: float = 1.16,
    focus: tuple[float, float] = (0.5, 0.42),
    base: Image.Image | None = None,
) -> Image.Image:
    z = lerp(z0, z1, ease_in_out(t))
    zmax = max(z0, z1, 1.01)
    if base is None:
        base = fit_cover(src, int(W * zmax) + 4, int(H * zmax) + 4)
    cw = max(2, int(base.width / zmax * (zmax / z)))
    ch = max(2, int(base.height / zmax * (zmax / z)))
    cw = min(cw, base.width)
    ch = min(ch, base.height)
    # keep 16:9 crop
    if cw / ch > W / H:
        cw = int(ch * W / H)
    else:
        ch = int(cw * H / W)
    cx = focus[0] * base.width
    cy = focus[1] * base.height
    x0 = int(cx - cw / 2)
    y0 = int(cy - ch / 2)
    x0 = max(0, min(base.width - cw, x0))
    y0 = max(0, min(base.height - ch, y0))
    crop = base.crop((x0, y0, x0 + cw, y0 + ch))
    return crop.resize((W, H), Image.Resampling.LANCZOS)


def paste(dst: Image.Image, src: Image.Image, xy: tuple[int, int], opacity: float = 1.0) -> None:
    if opacity <= 0.01:
        return
    src = src if src.mode == "RGBA" else src.convert("RGBA")
    if opacity < 0.999:
        a = src.split()[-1].point(lambda p: int(p * opacity))
        src = src.copy()
        src.putalpha(a)
    dst.paste(src, xy, src)


def caption_plate(text: str, sub: str | None = None) -> Image.Image:
    """Dark bar so type never fights the product UI."""
    title = text_img(text, F_MED, WHITE)
    sub_im = text_img(sub, F_EYE, MUTED) if sub else None
    pad_x, pad_y = 28, 18
    w = title.width + pad_x * 2
    h = title.height + pad_y * 2
    if sub_im:
        w = max(w, sub_im.width + pad_x * 2)
        h += sub_im.height + 8
    plate = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(plate)
    d.rectangle((0, 0, w - 1, h - 1), fill=(0, 0, 0, 210))
    paste(plate, title, (pad_x, pad_y))
    if sub_im:
        paste(plate, sub_im, (pad_x, pad_y + title.height + 6))
    return plate


def text_img(
    text: str,
    fnt: ImageFont.FreeTypeFont,
    fill: tuple[int, int, int] = WHITE,
    tracking: int = 0,
) -> Image.Image:
    if tracking == 0:
        dummy = Image.new("RGBA", (8, 8))
        box = ImageDraw.Draw(dummy).textbbox((0, 0), text, font=fnt)
        w, h = max(1, box[2] - box[0] + 8), max(1, box[3] - box[1] + 8)
        im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        ImageDraw.Draw(im).text((-box[0] + 2, -box[1] + 2), text, font=fnt, fill=fill + (255,))
        return im
    # manual tracking
    dummy = Image.new("RGBA", (8, 8))
    dr = ImageDraw.Draw(dummy)
    glyphs = []
    total = 0
    h = 8
    for ch in text:
        box = dr.textbbox((0, 0), ch, font=fnt)
        gw, gh = box[2] - box[0], box[3] - box[1]
        glyphs.append((ch, box, gw, gh))
        total += gw + tracking
        h = max(h, gh + 8)
    im = Image.new("RGBA", (max(1, total + 8), h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x = 2
    for ch, box, gw, gh in glyphs:
        d.text((x - box[0], 2 - box[1]), ch, font=fnt, fill=fill + (255,))
        x += gw + tracking
    return im


def grid_bg(strength: int = 22) -> Image.Image:
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    step = 56
    col = (strength, strength, strength)
    for x in range(0, W, step):
        d.line((x, 0, x, H), fill=col)
    for y in range(0, H, step):
        d.line((0, y, W, y), fill=col)
    return im


def vignette(im: Image.Image, amount: float = 0.28) -> Image.Image:
    arr = np.asarray(im).astype(np.float32)
    yy, xx = np.mgrid[0:H, 0:W]
    nx = (xx / (W - 1) - 0.5) * 2
    ny = (yy / (H - 1) - 0.5) * 2
    r = np.sqrt(nx * nx + ny * ny)
    v = 1 - amount * np.clip((r - 0.55) / 0.8, 0, 1) ** 1.4
    arr *= v[..., None]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")


def grade(im: Image.Image, grain: np.ndarray) -> Image.Image:
    im = ImageEnhance.Contrast(im).enhance(1.05)
    im = ImageEnhance.Color(im).enhance(1.04)
    arr = np.asarray(im).astype(np.int16)
    arr = np.clip(arr + grain, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGB")


def rounded_rect(draw: ImageDraw.ImageDraw, box, r: int, fill, outline=None, width: int = 1) -> None:
    draw.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)


def make_cursor() -> Image.Image:
    im = Image.new("RGBA", (28, 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pts = [(1, 1), (1, 30), (8, 24), (14, 38), (18, 36), (12, 22), (24, 22)]
    d.polygon(pts, fill=(255, 255, 255, 255), outline=(0, 0, 0, 220))
    return im


def click_ring(r: int, alpha: int) -> Image.Image:
    s = r * 2 + 8
    im = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((4, 4, s - 4, s - 4), outline=MINT + (alpha,), width=2)
    return im


# ---------------------------------------------------------------------------
# Audio
# ---------------------------------------------------------------------------

def env(n: int, a: int, r: int) -> np.ndarray:
    e = np.ones(n, dtype=np.float32)
    if a > 0:
        e[:a] = np.linspace(0, 1, a)
    if r > 0:
        e[-r:] *= np.linspace(1, 0, r)
    return e


def synth_score(seconds: float, sr: int = 44100) -> np.ndarray:
    n = int(seconds * sr)
    t = np.arange(n, dtype=np.float32) / sr
    bpm = 120.0
    beat = 60.0 / bpm
    out = np.zeros(n, dtype=np.float32)

    def place(sig: np.ndarray, at: float, gain: float = 1.0) -> None:
        i = int(at * sr)
        if i >= n:
            return
        if i < 0:
            sig = sig[-i:]
            i = 0
            if len(sig) == 0:
                return
        sl = min(len(sig), n - i)
        if sl <= 0:
            return
        out[i : i + sl] += sig[:sl] * gain

    # kick
    def kick() -> np.ndarray:
        ln = int(0.18 * sr)
        tt = np.arange(ln, dtype=np.float32) / sr
        freq = 148 * np.exp(-tt * 18) + 42
        body = np.sin(2 * np.pi * np.cumsum(freq) / sr)
        click = np.sin(2 * np.pi * 1800 * tt) * np.exp(-tt * 80)
        return (body * np.exp(-tt * 14) + 0.12 * click) * env(ln, 20, 80)

    # snare / clap
    def clap() -> np.ndarray:
        ln = int(0.22 * sr)
        tt = np.arange(ln, dtype=np.float32) / sr
        noise = np.random.randn(ln).astype(np.float32)
        # crude band
        k = np.array([1, -2, 1], dtype=np.float32)
        mid = np.convolve(noise, k, mode="same")
        tone = np.sin(2 * np.pi * 210 * tt)
        return (0.72 * mid + 0.18 * tone) * np.exp(-tt * 16) * 0.55

    def hat(open_hat: bool = False) -> np.ndarray:
        ln = int((0.09 if not open_hat else 0.22) * sr)
        noise = np.random.randn(ln).astype(np.float32)
        hp = noise - np.convolve(noise, np.ones(12) / 12, mode="same")
        decay = 28 if not open_hat else 11
        tt = np.arange(ln, dtype=np.float32) / sr
        return hp * np.exp(-tt * decay) * (0.16 if not open_hat else 0.1)

    def bass(freq: float, dur: float) -> np.ndarray:
        ln = int(dur * sr)
        tt = np.arange(ln, dtype=np.float32) / sr
        # slightly detuned sines, no harsh squares
        s = (
            0.7 * np.sin(2 * np.pi * freq * tt)
            + 0.22 * np.sin(2 * np.pi * freq * 2 * tt)
            + 0.08 * np.sin(2 * np.pi * freq * 0.5 * tt)
        )
        return s * env(ln, int(0.01 * sr), int(0.08 * sr)) * 0.34

    def pluck(freq: float) -> np.ndarray:
        ln = int(0.55 * sr)
        tt = np.arange(ln, dtype=np.float32) / sr
        s = np.sin(2 * np.pi * freq * tt) + 0.25 * np.sin(2 * np.pi * freq * 2.01 * tt)
        return s * np.exp(-tt * 6.5) * 0.16

    def whoosh(dur: float = 0.28) -> np.ndarray:
        ln = int(dur * sr)
        noise = np.random.randn(ln).astype(np.float32)
        tt = np.arange(ln, dtype=np.float32) / sr
        sweep = np.sin(2 * np.pi * (420 + 1400 * tt / dur) * tt) * 0.08
        return (noise * 0.12 + sweep) * env(ln, int(0.02 * sr), int(0.12 * sr))

    # progression Am / F / G / Em  (A2 F2 G2 E2)
    roots = [110.0, 87.31, 98.0, 82.41]
    beats = int(seconds / beat)

    for i in range(beats):
        at = i * beat
        # kick on 1 and 3, ghost on 4+
        if i % 4 == 0:
            place(kick(), at, 1.0)
        elif i % 4 == 2:
            place(kick(), at, 0.82)
        elif i % 4 == 3 and i > 8:
            place(kick(), at + beat * 0.5, 0.28)
        if i % 4 == 2:
            place(clap(), at, 0.7)
        # hats, slightly humanized
        jitter = (random.random() - 0.5) * 0.012
        place(hat(False), at + jitter, 0.7 + 0.2 * (i % 3 == 0))
        place(hat(False), at + beat * 0.5 + jitter * 0.4, 0.45)
        if i % 8 == 6:
            place(hat(True), at + beat * 0.5, 0.55)
        # bass
        root = roots[(i // 4) % 4]
        if i % 2 == 0:
            place(bass(root, beat * 1.85), at, 1.0)
        # melody from bar 2, sparse
        if 8 <= i < beats - 8 and i % 4 == 0:
            scale = [0, 3, 7, 10, 12, 15]
            deg = scale[(i // 4) % len(scale)]
            place(pluck(root * 2 * (2 ** (deg / 12))), at + beat * 0.0, 0.9)
        if 16 <= i < beats - 6 and i % 8 == 4:
            place(pluck(root * 2 * (2 ** (7 / 12))), at + beat * 0.75, 0.55)

    # risers into title / cli / cta
    for hit in (4.15, 13.7, 22.1, 41.2):
        place(whoosh(0.32), hit, 0.9)
    # soft tick on type
    for hit in (0.35, 0.48, 0.61, 0.74, 0.88, 1.02, 1.16, 1.3, 1.44, 1.58, 1.72, 1.88, 2.04):
        tick = hat(False) * 0.55
        place(tick, hit, 0.35)

    # room tone / vinyl
    dust = np.random.randn(n).astype(np.float32) * 0.006
    # a few pops
    for _ in range(18):
        p = random.randint(0, n - 40)
        dust[p : p + 18] += (np.random.randn(18) * 0.02).astype(np.float32)

    # sidechain-ish duck on kick beats
    duck = np.ones(n, dtype=np.float32)
    for i in range(beats):
        if i % 2 == 0:
            a = int(i * beat * sr)
            ln = int(0.16 * sr)
            if a + ln < n:
                duck[a : a + ln] *= np.linspace(0.72, 1.0, ln)

    mix = (out * duck + dust) * 0.72
    # fade
    fade_in = int(0.08 * sr)
    fade_out = int(1.4 * sr)
    mix[:fade_in] *= np.linspace(0, 1, fade_in)
    mix[-fade_out:] *= np.linspace(1, 0, fade_out)
    peak = np.max(np.abs(mix)) or 1.0
    mix = np.clip(mix / peak * 0.88, -1, 1)
    return mix


def write_wav(path: Path, samples: np.ndarray, sr: int = 44100) -> None:
    pcm = (samples * 32767).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(pcm.tobytes())


def maybe_bed(custom: np.ndarray, sr: int = 44100) -> np.ndarray:
    """Layer a ducked real bed if present. Custom stays the spine."""
    bed_path = ROOT / "audio" / "crypto.mp3"
    if not bed_path.exists():
        return custom
    tmp = ROOT / "work" / "bed.wav"
    tmp.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(bed_path),
            "-ac",
            "1",
            "-ar",
            str(sr),
            "-t",
            str(DURATION + 1),
            str(tmp),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    with wave.open(str(tmp), "rb") as wf:
        raw = wf.readframes(wf.getnframes())
        bed = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if len(bed) < len(custom):
        bed = np.pad(bed, (0, len(custom) - len(bed)))
    bed = bed[: len(custom)]
    # high-cut a bit so it sits under
    k = 9
    kernel = np.ones(k, dtype=np.float32) / k
    bed = np.convolve(bed, kernel, mode="same") * 0.22
    mix = custom * 0.92 + bed
    peak = np.max(np.abs(mix)) or 1.0
    return np.clip(mix / peak * 0.9, -1, 1)


# ---------------------------------------------------------------------------
# CLI window
# ---------------------------------------------------------------------------

def render_cli(t: float) -> Image.Image:
    """t is 0-1 over the CLI scene."""
    im = grid_bg(16)
    win_w, win_h = 1280, 720
    x0, y0 = (W - win_w) // 2, (H - win_h) // 2 - 10
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    rounded_rect(d, (x0, y0, x0 + win_w, y0 + win_h), 10, fill=(8, 8, 8, 245), outline=(40, 40, 40, 255))
    d.rectangle((x0, y0, x0 + win_w, y0 + 38), fill=(14, 14, 14, 255))
    for i, col in enumerate([(255, 95, 87), (255, 189, 46), (40, 200, 64)]):
        d.ellipse((x0 + 16 + i * 18, y0 + 13, x0 + 28 + i * 18, y0 + 25), fill=col + (255,))
    title = text_img("whocodedmore  ·  local scan", F_EYE, MUTED)
    paste(layer, title, (x0 + 78, y0 + 11))

    # content
    px, py = x0 + 36, y0 + 64
    head = text_img("bowl   water · tokens + $ · lines    measured locally", F_EYE, MUTED)
    paste(layer, head, (px, py), opacity=min(1, t * 4))

    fill = ease_out(clamp((t - 0.08) / 0.42))
    bars = [
        ("water ", WATER, "2.02 kL", "0.01 ml/tok"),
        ("tokens", TOKENS, "315.2M  ·  $1,365", "Claude · Codex · Copilot"),
        ("code  ", MINT, "12,543 lines", "git only  ·  118 files"),
    ]
    by = py + 48
    for i, (label, col, value, note) in enumerate(bars):
        appear = ease_out(clamp((t - 0.05 - i * 0.04) / 0.18))
        if appear <= 0:
            continue
        lab = text_img(label, F_MONO, col)
        paste(layer, lab, (px, by + i * 78), appear)
        bx = px + 130
        bw, bh = 620, 18
        d.rectangle((bx, by + i * 78 + 8, bx + bw, by + i * 78 + 8 + bh), fill=(24, 24, 24, 255))
        fw = int(bw * fill * appear)
        if fw > 0:
            d.rectangle((bx, by + i * 78 + 8, bx + fw, by + i * 78 + 8 + bh), fill=col + (255,))
        val = text_img(value, F_MONO, WHITE)
        paste(layer, val, (bx + bw + 24, by + i * 78 - 2), appear)
        nt = text_img(note, F_EYE, MUTED)
        paste(layer, nt, (bx, by + i * 78 + 32), appear * 0.9)

    tools = text_img(
        "tools   Claude Code · Codex · Cursor · Copilot · Gemini · OpenClaw",
        F_EYE,
        MUTED,
    )
    paste(layer, tools, (px, by + 250), ease_out(clamp((t - 0.48) / 0.2)))

    foot = text_img("local preview   nothing uploaded", F_EYE, MINT)
    paste(layer, foot, (px, by + 290), ease_out(clamp((t - 0.58) / 0.2)))

    mix = Image.alpha_composite(im.convert("RGBA"), layer).convert("RGB")
    return mix


# ---------------------------------------------------------------------------
# Scenes
# ---------------------------------------------------------------------------

class Cache:
    landing: Image.Image
    landing_base: Image.Image
    docs: Image.Image
    docs_base: Image.Image
    login: Image.Image
    login_base: Image.Image
    p1: Image.Image
    p1_base: Image.Image
    p2: Image.Image
    p2_base: Image.Image
    board: Image.Image
    board_base: Image.Image
    cli_still: Image.Image
    glass: Image.Image
    glass_sm: Image.Image
    drop: Image.Image
    flame: Image.Image
    code: Image.Image
    bill: Image.Image
    token: Image.Image
    cursor: Image.Image
    grid: Image.Image
    grain: np.ndarray
    landing_frames: list[Path]
    profile_frames: list[Path]


C = Cache()


def pick_still(*names: str) -> Image.Image:
    for n in names:
        for folder in (ROOT / "raw", REPO_STILLS, ROOT / "stills"):
            p = folder / n
            if p.exists():
                return Image.open(p).convert("RGB")
    return grid_bg()


def extract_clip(src: Path, dest: Path, seconds: float, start: float = 1.2) -> list[Path]:
    dest.mkdir(parents=True, exist_ok=True)
    marker = dest / "done"
    if not marker.exists():
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-ss",
                str(start),
                "-i",
                str(src),
                "-t",
                str(seconds),
                "-vf",
                "scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,fps=30",
                str(dest / "f_%04d.png"),
            ],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        marker.write_text("ok")
    return sorted(dest.glob("f_*.png"))


def init_cache() -> None:
    C.landing = pick_still("landing.png")
    C.docs = pick_still("docs.png")
    C.login = pick_still("login.png")
    C.p1 = pick_still("profile_1.png", "profile.png")
    C.p2 = pick_still("profile_2.png", "board.png")
    C.board = pick_still("board.png", "profile_1.png")
    C.cli_still = pick_still("cli.png")
    zmax = 1.16
    C.landing_base = fit_cover(C.landing, int(W * zmax) + 4, int(H * zmax) + 4)
    C.docs_base = fit_cover(C.docs, int(W * zmax) + 4, int(H * zmax) + 4)
    C.login_base = fit_cover(C.login, int(W * zmax) + 4, int(H * zmax) + 4)
    C.p1_base = fit_cover(C.p1, int(W * zmax) + 4, int(H * zmax) + 4)
    C.p2_base = fit_cover(C.p2, int(W * zmax) + 4, int(H * zmax) + 4)
    C.board_base = fit_cover(C.board, int(W * zmax) + 4, int(H * zmax) + 4)
    C.glass = sticker("glass-hero.png")
    C.glass_sm = sticker("glass-mark.png")
    C.drop = sticker("water-drop.png")
    C.flame = sticker("flame.png")
    C.code = sticker("code-mark.png")
    C.bill = sticker("bill.png")
    C.token = sticker("token.png")
    C.cursor = make_cursor()
    C.grid = grid_bg(20)
    C.grain = np.random.randint(-7, 8, (H, W, 1), dtype=np.int16)
    C.landing_frames = []
    C.profile_frames = []
    land_vid = ROOT / "footage" / "landing.webm"
    prof_vid = ROOT / "footage" / "profile_1.webm"
    if land_vid.exists():
        print("extract landing clip…")
        C.landing_frames = extract_clip(land_vid, ROOT / "work" / "landf", 9.0, 1.4)
    if prof_vid.exists():
        print("extract profile clip…")
        C.profile_frames = extract_clip(prof_vid, ROOT / "work" / "proff", 8.0, 1.6)


def scale_sticker(im: Image.Image, h: int) -> Image.Image:
    ratio = h / im.height
    return im.resize((max(1, int(im.width * ratio)), h), Image.Resampling.LANCZOS)


def rotate(im: Image.Image, deg: float) -> Image.Image:
    return im.rotate(deg, resample=Image.Resampling.BICUBIC, expand=True)


def frame_open(t: float) -> Image.Image:
    im = C.grid.copy()
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    cmd = "npx whocodedmore@latest"
    typed = int(ease_out(clamp((t - 0.08) / 0.55)) * len(cmd))
    shown = cmd[:typed]
    caret_on = (int(t * 8) % 2) == 0 or typed < len(cmd)
    line = "$ " + shown + ("█" if caret_on else "")
    img = text_img(line, F_MONO_LG, WHITE)
    paste(ov, img, (120, 470), ease_out(clamp(t / 0.12)))
    hint = text_img("one command. nothing leaves but totals.", F_EYE, MUTED)
    paste(ov, hint, (120, 530), ease_out(clamp((t - 0.62) / 0.25)))
    g = scale_sticker(C.glass_sm, 92)
    paste(ov, g, (120, 120), ease_out(clamp((t - 0.05) / 0.2)))
    word = text_img("whocodedmore", F_EYE, WHITE)
    paste(ov, word, (230, 152), ease_out(clamp((t - 0.08) / 0.2)))
    drop = scale_sticker(C.drop, 160)
    paste(ov, rotate(drop, -8), (1580, 720), ease_out(clamp((t - 0.35) / 0.3)) * 0.92)
    im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
    return im


def frame_title(t: float) -> Image.Image:
    im = C.grid.copy()
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    a1 = ease_out(clamp(t / 0.22))
    a2 = ease_out(clamp((t - 0.12) / 0.22))
    who = text_img("Who coded", F_HERO, WHITE)
    more = text_img("more?", F_HERO, MINT)
    paste(ov, who, (120, 360), a1)
    paste(ov, more, (120 + who.width + 18, 360), a2)
    sub = text_img("Authentic git lines. Real AI tokens. Derived water.", F_SUB, MUTED)
    paste(ov, sub, (124, 490), ease_out(clamp((t - 0.28) / 0.25)))
    g = scale_sticker(C.glass, 420)
    g = rotate(g, lerp(-6, -2, t))
    paste(ov, g, (1280, 280), ease_out_back(clamp((t - 0.08) / 0.35)))
    fl = scale_sticker(C.flame, 150)
    paste(ov, rotate(fl, 8), (1180, 720), ease_out(clamp((t - 0.4) / 0.25)) * 0.9)
    im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
    return im


def frame_problem(t: float) -> Image.Image:
    im = C.grid.copy()
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    lines = [
        (0.00, "Most boards count junk."),
        (0.28, "Token boards skip the code."),
        (0.56, "This one refuses both."),
    ]
    y = 340
    for start, line in lines:
        a = ease_out(clamp((t - start) / 0.18))
        col = MINT if "refuses" in line else WHITE
        img = text_img(line, F_MED, col)
        paste(ov, img, (140, y), a)
        y += 86
    bill = scale_sticker(C.bill, 220)
    paste(ov, rotate(bill, 14), (1420, 160), ease_out(clamp((t - 0.15) / 0.3)) * 0.88)
    tok = scale_sticker(C.token, 140)
    paste(ov, rotate(tok, -12), (1560, 720), ease_out(clamp((t - 0.35) / 0.25)) * 0.9)
    im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
    return im


def frame_cli(t: float) -> Image.Image:
    bg = render_cli(t)
    # punch zoom in the second half
    if t > 0.55:
        z = lerp(1.0, 1.14, ease_in_out((t - 0.55) / 0.45))
        cw, ch = int(W / z), int(H / z)
        # bias toward the bars
        x0 = int((W - cw) * 0.42)
        y0 = int((H - ch) * 0.38)
        bg = bg.crop((x0, y0, x0 + cw, y0 + ch)).resize((W, H), Image.Resampling.LANCZOS)
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    if t > 0.12:
        a = ease_out(clamp((t - 0.12) / 0.2))
        drop = scale_sticker(C.drop, 120)
        paste(ov, drop, (70, 240), a)
    if t > 0.22:
        a = ease_out(clamp((t - 0.22) / 0.2))
        fl = scale_sticker(C.flame, 120)
        paste(ov, fl, (70, 400), a)
    if t > 0.32:
        a = ease_out(clamp((t - 0.32) / 0.2))
        cd = scale_sticker(C.code, 110)
        paste(ov, cd, (64, 560), a)
    tag = text_img("THREE BARS. SAME SCAN.", F_EYE, MUTED)
    paste(ov, tag, (80, 84), ease_out(clamp(t / 0.2)))
    return Image.alpha_composite(bg.convert("RGBA"), ov).convert("RGB")


def video_or_still(
    frames: list[Path],
    t: float,
    still: Image.Image,
    base: Image.Image,
    focus: tuple[float, float],
    z0: float = 1.0,
    z1: float = 1.08,
) -> Image.Image:
    if frames:
        idx = min(len(frames) - 1, int(t * (len(frames) - 1)))
        bg = Image.open(frames[idx]).convert("RGB")
        z = lerp(z0, z1, ease_in_out(t))
        cw, ch = int(W / z), int(H / z)
        x0 = int(focus[0] * (W - cw))
        y0 = int(focus[1] * (H - ch))
        return bg.crop((x0, y0, x0 + cw, y0 + ch)).resize((W, H), Image.Resampling.LANCZOS)
    return kenburns(still, t, z0, z1, focus, base)


def frame_landing(t: float) -> Image.Image:
    focus = (0.62, 0.36)
    bg = video_or_still(C.landing_frames, t, C.landing, C.landing_base, focus, 1.0, 1.10)
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    plate = caption_plate("18,766,467 lines. Live.", "7.2B tokens  ·  $35.5K  ·  26.86 kL")
    paste(ov, plate, (64, 64), ease_out(clamp(t / 0.16)))
    return Image.alpha_composite(bg.convert("RGBA"), ov).convert("RGB")


def frame_docs(t: float) -> Image.Image:
    bg = kenburns(C.docs, t, 1.0, 1.08, (0.50, 0.42), C.docs_base)
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    plate = caption_plate("Git folders only.", "Comments dropped. Vendor skipped.")
    paste(ov, plate, (64, H - plate.height - 56), ease_out(clamp(t / 0.16)))
    return Image.alpha_composite(bg.convert("RGBA"), ov).convert("RGB")


def frame_profile(t: float) -> Image.Image:
    if t < 0.55:
        local = t / 0.55
        bg = video_or_still(C.profile_frames, local, C.p1, C.p1_base, (0.5, 0.28), 1.0, 1.08)
        plate = caption_plate("#1 on the board", "5.4M lines  ·  16.8M tokens")
    else:
        local = (t - 0.55) / 0.45
        bg = kenburns(C.p2, local, 1.0, 1.08, (0.50, 0.28), C.p2_base)
        plate = caption_plate("Public profiles", "Follow. Compare. Climb.")
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    paste(ov, plate, (64, 64), 1.0)
    return Image.alpha_composite(bg.convert("RGBA"), ov).convert("RGB")


def frame_privacy(t: float) -> Image.Image:
    im = C.grid.copy()
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    a1 = ease_out(clamp(t / 0.2))
    a2 = ease_out(clamp((t - 0.16) / 0.22))
    paste(ov, text_img("Only totals leave.", F_HERO, WHITE), (120, 390), a1)
    paste(ov, text_img("Never your code.", F_HERO, MINT), (120, 500), a2)
    paste(ov, text_img("No paths. No prompts. No file names.", F_SUB, MUTED), (124, 630), a2)
    g = scale_sticker(C.glass, 280)
    paste(ov, rotate(g, 5), (1480, 620), ease_out(clamp((t - 0.2) / 0.3)))
    return Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")


def frame_cta(t: float) -> Image.Image:
    im = C.grid.copy()
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    paste(ov, scale_sticker(C.glass_sm, 72), (120, 90), ease_out(clamp(t / 0.15)))
    paste(ov, text_img("whocodedmore", F_EYE, WHITE), (210, 112), ease_out(clamp(t / 0.15)))
    cmd = text_img("npx whocodedmore@latest", F_MONO_LG, WHITE)
    # command plate
    plate = Image.new("RGBA", (cmd.width + 64, cmd.height + 36), (0, 0, 0, 0))
    pd = ImageDraw.Draw(plate)
    rounded_rect(pd, (0, 0, plate.width - 1, plate.height - 1), 2, fill=(12, 12, 12, 255), outline=(42, 42, 42, 255))
    paste(plate, cmd, (28, 10))
    paste(ov, plate, (120, 430), ease_out(clamp((t - 0.08) / 0.2)))
    paste(ov, text_img("whocodedmore.com", F_MED, MINT), (120, 560), ease_out(clamp((t - 0.22) / 0.2)))
    paste(
        ov,
        text_img("count  ·  sync  ·  climb", F_EYE, MUTED),
        (124, 630),
        ease_out(clamp((t - 0.34) / 0.2)),
    )
    g = scale_sticker(C.glass, 380)
    paste(ov, rotate(g, -4), (1320, 300), ease_out_back(clamp((t - 0.1) / 0.35)))
    fl = scale_sticker(C.flame, 130)
    paste(ov, fl, (1260, 780), ease_out(clamp((t - 0.4) / 0.25)) * 0.88)
    drop = scale_sticker(C.drop, 150)
    paste(ov, drop, (1680, 120), ease_out(clamp((t - 0.28) / 0.25)) * 0.85)
    return Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")


SCENES = [
    # (start, end, fn)
    (0.0, 3.6, frame_open),
    (3.6, 7.4, frame_title),
    (7.4, 11.6, frame_problem),
    (11.6, 18.4, frame_cli),
    (18.4, 27.2, frame_landing),
    (27.2, 30.4, frame_docs),
    (30.4, 38.0, frame_profile),
    (38.0, 41.6, frame_privacy),
    (41.6, 48.0, frame_cta),
]


def scene_at(abs_t: float):
    for start, end, fn in SCENES:
        if abs_t + 1e-6 < end or end == SCENES[-1][1]:
            if abs_t >= start or (start == 0 and abs_t < end):
                if start <= abs_t < end or (abs_t >= SCENES[-1][0] and fn is frame_cta):
                    local = (abs_t - start) / max(0.001, end - start)
                    return fn, clamp(local)
    return frame_cta, 1.0


def render_frame(i: int) -> Image.Image:
    t = i / FPS
    fn, local = scene_at(min(t, DURATION - 1e-4))
    im = fn(local)
    # tiny crossfade at cuts
    for start, end, _ in SCENES[1:]:
        fade = 0.07
        if start <= t < start + fade:
            prev_fn, prev_local = scene_at(start - 1e-3)
            prev = prev_fn(prev_local)
            a = 1 - (t - start) / fade
            im = Image.blend(im, prev, a * 0.55)
            break
    im = vignette(im, 0.22)
    # stable-ish grain (shimmer)
    g = np.roll(C.grain, (i * 3) % 17, axis=0)
    im = grade(im, g)
    return im


def encode(path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgb24",
        "-s",
        f"{W}x{H}",
        "-r",
        str(FPS),
        "-i",
        "pipe:0",
        "-c:v",
        "libx264",
        "-preset",
        "medium",
        "-crf",
        "16",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        str(path),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None
    for i in range(NFRAMES):
        fr = render_frame(i)
        proc.stdin.write(fr.convert("RGB").tobytes())
        if i % 60 == 0:
            print(f"frame {i}/{NFRAMES}  {i/FPS:.1f}s", flush=True)
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg encode failed {rc}")


def mux(video: Path, audio: Path, out: Path) -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            str(video),
            "-i",
            str(audio),
            "-c:v",
            "copy",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-shortest",
            "-movflags",
            "+faststart",
            str(out),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )


def main() -> None:
    load_fonts()
    init_cache()
    work = ROOT / "work"
    work.mkdir(parents=True, exist_ok=True)
    outdir = ROOT / "out"
    outdir.mkdir(parents=True, exist_ok=True)

    print("score…")
    samples = synth_score(DURATION + 0.4)
    try:
        samples = maybe_bed(samples)
    except Exception as exc:
        print("bed skip", exc)
    wav = work / "score.wav"
    write_wav(wav, samples)

    silent = work / "picture.mp4"
    print("picture…")
    encode(silent)

    final = outdir / "whocodedmore-launch.mp4"
    print("mux…")
    mux(silent, wav, final)
    print("wrote", final, "size", final.stat().st_size)


if __name__ == "__main__":
    main()
