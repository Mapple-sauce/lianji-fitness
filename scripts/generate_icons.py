"""Generate the small set of PWA icons for 练记 with Pillow.

Usage: python scripts/generate_icons.py
Requires: Pillow and a Chinese serif font available on the build machine.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "icons"
OUT.mkdir(parents=True, exist_ok=True)

INK = (28, 42, 34, 255)
ORANGE = (224, 89, 47, 255)
CREAM = (255, 247, 233, 255)
LIME = (206, 217, 120, 255)

FONT_CANDIDATES = [
    Path("C:/Windows/Fonts/STZHONGS.TTF"),
    Path("C:/Windows/Fonts/NotoSerifSC-VF.ttf"),
    Path("C:/Windows/Fonts/simsunb.ttf"),
    Path("C:/Windows/Fonts/simhei.ttf"),
]


def find_font_path() -> Path:
    for candidate in FONT_CANDIDATES:
        if candidate.exists():
            return candidate
    raise FileNotFoundError("No Chinese serif font found")


def draw_icon(size: int, *, maskable: bool = False) -> Image.Image:
    scale = 4
    canvas = Image.new("RGBA", (size * scale, size * scale), INK)
    draw = ImageDraw.Draw(canvas)

    # Paper grain: a very quiet dot grid, drawn as tiny consistent points.
    dot = (255, 245, 230, 16)
    step = max(1, size // 14) * scale
    for y in range(0, size * scale, step):
        for x in range(0, size * scale, step):
            draw.ellipse((x, y, x + scale, y + scale), fill=dot)

    center = size * scale / 2
    radius = size * scale * (0.315 if maskable else 0.355)

    # A warm seal: orange disc with a thin cream inset ring.
    box = (center - radius, center - radius, center + radius, center + radius)
    draw.ellipse(box, fill=ORANGE)
    ring_width = max(2, int(size * scale * 0.013))
    inset = size * scale * 0.022
    draw.ellipse(
        (center - radius + inset, center - radius + inset, center + radius - inset, center + radius - inset),
        outline=(255, 247, 233, 90),
        width=ring_width,
    )

    font_size = int(radius * 1.38)
    font = ImageFont.truetype(str(find_font_path()), font_size)
    text = "练"
    # Anchor "mm" isn't vertically optical for this glyph; use a manual offset.
    bbox = draw.textbbox((0, 0), text, font=font, stroke_width=0)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    tx = center - text_w / 2 - bbox[0]
    ty = center - text_h / 2 - bbox[1] - size * scale * 0.035
    draw.text((tx, ty), text, font=font, fill=CREAM)

    # A small lime tick as the "recorded" mark.
    tick_center = (center + radius * 0.53, center - radius * 0.53)
    tr = size * scale * (0.03 if maskable else 0.036)
    draw.ellipse(
        (tick_center[0] - tr, tick_center[1] - tr, tick_center[0] + tr, tick_center[1] + tr),
        fill=LIME,
    )

    return canvas.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    draw_icon(192).save(OUT / "icon-192.png")
    draw_icon(512).save(OUT / "icon-512.png")
    draw_icon(512, maskable=True).save(OUT / "icon-maskable-512.png")
    print("icons written to", OUT)


if __name__ == "__main__":
    main()
