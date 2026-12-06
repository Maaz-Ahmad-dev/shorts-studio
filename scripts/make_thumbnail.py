"""Thumbnails for a finished short: a vertical 1080x1920 cover and a landscape 1280x720.

Step 1, pick frames (writes a numbered contact sheet of candidate frames):
    python make_thumbnail.py final.mp4 out_dir --candidates 60,300,800,1200,2000
Step 2, build both thumbnails:
    python make_thumbnail.py final.mp4 out_dir --face 2096 --bg 60 \
        --lines "HE CRASHED|HIS OWN SHIP|ON PURPOSE?!" --name Blackbeard

--face  frame with the main character's big reaction (vertical cover + right side of landscape)
--bg    wide establishing frame (landscape background), defaults to --face
--lines 2-3 short lines split by "|"; the LAST line is drawn yellow and slightly bigger.
Needs Pillow and a full ffmpeg (PATH, imageio-ffmpeg, or pirate/out/ffbin style folder via --ffmpeg).
"""
import argparse, os, shutil, subprocess, sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFont

FONT_CANDIDATES = ["C:/Windows/Fonts/impact.ttf", "/Library/Fonts/Impact.ttf",
                   "/usr/share/fonts/truetype/msttcorefonts/Impact.ttf", "C:/Windows/Fonts/arialbd.ttf"]
INK, DARK, WHITE, YELLOW = "#120c14", "#140d1c", "#ffffff", "#ffd23c"


def find_ffmpeg(explicit):
    if explicit:
        return explicit
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        pass
    exe = shutil.which("ffmpeg")
    if not exe:
        sys.exit("ffmpeg not found: pip install imageio-ffmpeg or pass --ffmpeg")
    return exe


def grab(ffmpeg, video, frame, out_dir, fps):
    path = os.path.join(out_dir, f"f{frame}.png")
    if not os.path.exists(path):
        subprocess.run([ffmpeg, "-v", "error", "-y", "-ss", f"{frame / fps:.3f}", "-i", video,
                        "-frames:v", "1", path], check=True)
    return Image.open(path).convert("RGB")


def font(size):
    for p in FONT_CANDIDATES:
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


def draw_lines(d, lines, cx, y, size):
    for i, txt in enumerate(lines):
        last = i == len(lines) - 1
        s = int(size * (1.09 if last else 1.0))
        f = font(s)
        # shrink a line that would overflow its column
        while d.textlength(txt, font=f) > cx * 1.9 and s > 40:
            s -= 6; f = font(s)
        w = d.textlength(txt, font=f)
        d.text((cx - w / 2, y), txt, font=f, fill=YELLOW if last else WHITE,
               stroke_width=max(6, s // 11), stroke_fill=INK)
        y += int(s * 1.03)


def vertical(face, lines):
    v = face.resize((1080, 1920), Image.LANCZOS)
    v = ImageEnhance.Contrast(ImageEnhance.Color(v).enhance(1.12)).enhance(1.05)
    g = Image.new("L", v.size, 0); gd = ImageDraw.Draw(g)
    for y in range(700):  # dark top band so the text pops
        gd.line([(0, y), (1080, y)], fill=int(150 * (1 - y / 700) ** 1.5))
    v = Image.composite(Image.new("RGB", v.size, DARK), v, g)
    draw_lines(ImageDraw.Draw(v), lines, 540, 90, 150)
    return v


def landscape(face, bg, lines, bgtop=0.12):
    L = Image.new("RGB", (1280, 720), DARK)
    W, H = bg.size  # crop a 16:9 band from the middle-upper part of the wide frame
    bh = int(W * 9 / 16); top = max(0, min(H - bh, int(H * bgtop)))
    L.paste(ImageEnhance.Brightness(bg.crop((0, top, W, top + bh)).resize((1280, 720), Image.LANCZOS)).enhance(0.62))
    fw, fh = face.size  # lower ~78% of the vertical frame = the character
    crop = face.crop((int(fw * 0.03), int(fh * 0.22), fw, fh)).resize((504, 720), Image.LANCZOS)
    m = Image.new("L", crop.size, 255); md = ImageDraw.Draw(m)
    for x in range(60):
        md.line([(x, 0), (x, 720)], fill=int(255 * x / 60))
    L.paste(crop, (1280 - 504, 0), m)
    draw_lines(ImageDraw.Draw(L), lines, 395, 125, 118)
    return L


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video"); ap.add_argument("out_dir")
    ap.add_argument("--candidates"); ap.add_argument("--face", type=int); ap.add_argument("--bg", type=int); ap.add_argument("--bgtop", type=float, default=0.12)
    ap.add_argument("--lines"); ap.add_argument("--name", default="short")
    ap.add_argument("--fps", type=float, default=30); ap.add_argument("--ffmpeg")
    a = ap.parse_args()
    os.makedirs(a.out_dir, exist_ok=True)
    ff = find_ffmpeg(a.ffmpeg)

    if a.candidates:
        frames = [int(x) for x in a.candidates.split(",")]
        thumbs = [grab(ff, a.video, f, a.out_dir, a.fps).resize((270, 480)) for f in frames]
        cols = min(5, len(thumbs)); rows = (len(thumbs) + cols - 1) // cols
        sheet = Image.new("RGB", (cols * 280, rows * 520), "#222")
        d = ImageDraw.Draw(sheet)
        for i, (f, t) in enumerate(zip(frames, thumbs)):
            x, y = (i % cols) * 280 + 5, (i // cols) * 520 + 5
            sheet.paste(t, (x, y)); d.text((x + 6, y + 486), f"frame {f}", fill="#fff", font=font(26))
        p = os.path.join(a.out_dir, "candidates.jpg"); sheet.save(p, quality=88); print(p)
        return

    if a.face is None or not a.lines:
        sys.exit("need --face and --lines (or --candidates)")
    lines = [s.strip().upper() for s in a.lines.split("|") if s.strip()]
    face = grab(ff, a.video, a.face, a.out_dir, a.fps)
    bg = grab(ff, a.video, a.bg if a.bg is not None else a.face, a.out_dir, a.fps)
    pv = os.path.join(a.out_dir, f"{a.name}_thumbnail_vertical.jpg")
    pl = os.path.join(a.out_dir, f"{a.name}_thumbnail_landscape.jpg")
    vertical(face, lines).save(pv, quality=92)
    landscape(face, bg, lines, a.bgtop).save(pl, quality=92)
    print(pv); print(pl)


if __name__ == "__main__":
    main()
